import { Injectable, Logger, ConflictException } from '@nestjs/common';
import {
    apiBadRequest,
    apiForbidden,
    apiNotFound,
} from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Payment, PaymentStatusEnum } from '../payment/entities/payment.entity';
import { Order } from '../order/entities/order.entity';
import { Product } from '../product/entities/product.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { User } from '../user/entities/user.entity';
import { Coupon } from '../coupon/entities/coupon.entity';
import { PaymentStatus, UserRole, OrderStatus } from '../../shared/types/enums';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { PaymentPageQueryDto } from './dto/payment-page-query.dto';
import { EmailService } from '../email/email.service';
import { sendEmailSafely } from '../email/email-safe.wrapper';
import { PayosService } from './payos.service';
import { PayosWebhookDto } from './dto/payos-webhook.dto';
import type { PaymentLink } from '@payos/node';
import { GuestService } from '../guest/guest.service';
import { OrderService } from '../order/order.service';
import { parseMoney } from '../../shared/utils/product-price.util';
import { SupabaseService } from '../supabase/supabase.service';
import { RedisService } from '../../shared/services/redis.service';
import { RedisLockHelper } from '../../shared/helpers/redis-lock.helper';

@Injectable()
export class PaymentService {
    private readonly logger = new Logger(PaymentService.name);
    private readonly lockHelper: RedisLockHelper | null = null;

    constructor(
        @InjectRepository(Payment)
        private readonly paymentRepository: Repository<Payment>,
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        @InjectRepository(OrderItem)
        private readonly orderItemRepository: Repository<OrderItem>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(ProductVariant)
        private readonly variantRepository: Repository<ProductVariant>,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(Coupon)
        private readonly couponRepository: Repository<Coupon>,
        private readonly emailService: EmailService,
        private readonly payosService: PayosService,
        private readonly guestService: GuestService,
        private readonly orderService: OrderService,
        private readonly supabaseService: SupabaseService,
        private readonly redisService: RedisService,
        private readonly dataSource: DataSource,
    ) {
        // Initialize lock helper if Redis is available
        const redisClient = this.redisService.getClient();
        if (redisClient) {
            this.lockHelper = new RedisLockHelper(redisClient);
            this.logger.log('Redis distributed locking enabled for inventory management');
        } else {
            this.logger.warn(
                'Redis not available - inventory locking disabled. Risk of overselling in concurrent checkouts!',
            );
        }
    }

    private buildPayosItems(
        order: Order,
        paymentAmount: number,
    ): Array<{
        name: string;
        quantity: number;
        price: number;
    }> {
        const shipping = Math.round(parseMoney(order.shippingFee));
        const tax = Math.round(parseMoney(order.taxAmount));
        const productTarget = Math.max(0, paymentAmount - shipping - tax);

        const lines = (order.orderItems ?? []).map((item) => ({
            name: item.productName,
            quantity: item.quantity,
            price: Math.round(parseMoney(item.price)),
        }));

        const productSubtotal = lines.reduce(
            (sum, line) => sum + line.price * line.quantity,
            0,
        );

        if (productSubtotal > 0 && productSubtotal !== productTarget) {
            let allocated = 0;
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const lineSubtotal = line.price * line.quantity;
                if (i === lines.length - 1) {
                    const remainder = productTarget - allocated;
                    line.price = Math.max(
                        1,
                        Math.round(remainder / line.quantity),
                    );
                } else {
                    const adjustedSubtotal = Math.round(
                        (lineSubtotal / productSubtotal) * productTarget,
                    );
                    allocated += adjustedSubtotal;
                    line.price = Math.max(
                        1,
                        Math.round(adjustedSubtotal / line.quantity),
                    );
                }
            }
        }

        if (shipping > 0) {
            lines.push({
                name: 'Phí vận chuyển',
                quantity: 1,
                price: shipping,
            });
        }
        if (tax > 0) {
            lines.push({ name: 'Thuế', quantity: 1, price: tax });
        }

        return lines;
    }

    private async getUserUuid(userId: string): Promise<string> {
        if (this.guestService.isGuestUserId(userId)) {
            return this.guestService.getPoolUserUuid();
        }

        const user = await this.userRepository.findOne({
            where: { id: userId },
        });

        if (!user) {
            apiNotFound('errors.common.userNotFound');
        }

        return user.uuid;
    }

    async createPayment(
        userId: string,
        userRole: UserRole,
        dto: CreatePaymentDto,
    ): Promise<Payment> {
        const orderForAuth = await this.orderRepository.findOne({
            where: { id: dto.orderId },
        });

        if (!orderForAuth) {
            apiNotFound('errors.order.notFound');
        }

        if (userRole !== UserRole.ADMIN) {
            const userUuid = await this.getUserUuid(userId);
            if (orderForAuth.userId !== userUuid) {
                apiForbidden('errors.payment.forbiddenCreate');
            }
        }

        const order = await this.orderService.syncPendingOrderPricing(
            dto.orderId,
        );

        if (!order.orderItems || order.orderItems.length === 0) {
            apiBadRequest('errors.order.noItems');
        }

        type OrderCustomerField =
            | 'customerName'
            | 'customerEmail'
            | 'customerPhone'
            | 'shippingAddress'
            | 'billingAddress'
            | 'customerNote';

        const orderUpdatePayload: Partial<Order> = {};
        const updateOrderField = (
            field: OrderCustomerField,
            value?: string,
        ): void => {
            if (typeof value !== 'string') {
                return;
            }

            const normalizedValue = value.trim();
            const currentValue = order[field] ?? '';

            if (currentValue === normalizedValue) {
                return;
            }

            orderUpdatePayload[field] = normalizedValue;
            order[field] = normalizedValue;
        };

        updateOrderField('customerName', dto.customerName);
        updateOrderField('customerEmail', dto.customerEmail);
        updateOrderField('customerPhone', dto.customerPhone);
        updateOrderField('shippingAddress', dto.shippingAddress);
        updateOrderField('billingAddress', dto.billingAddress);
        updateOrderField('customerNote', dto.customerNote);

        if (Object.keys(orderUpdatePayload).length > 0) {
            await this.orderRepository.update(order.id, orderUpdatePayload);
        }

        if (order.payment?.status === PaymentStatusEnum.COMPLETED) {
            apiBadRequest('errors.order.alreadyPaid');
        }

        const syncedTotal = Math.round(parseMoney(order.totalAmount));
        if (
            order.payment &&
            (order.payment.status === PaymentStatusEnum.PENDING ||
                order.payment.status === PaymentStatusEnum.PROCESSING)
        ) {
            const paymentAmount = Math.round(parseMoney(order.payment.amount));
            if (
                paymentAmount === syncedTotal &&
                order.payment.qrCode &&
                order.payment.paymentLinkUrl
            ) {
                return order.payment;
            }
        } else if (
            order.payment &&
            order.payment.status !== PaymentStatusEnum.FAILED &&
            order.payment.status !== PaymentStatusEnum.REFUNDED
        ) {
            apiBadRequest('errors.payment.validPaymentExists');
        }

        if (!this.payosService.isEnabled()) {
            apiBadRequest('errors.payment.payosNotConfigured');
        }

        await this.ensureInventoryAvailable(order.id);

        const totalAmount = Math.round(parseMoney(order.totalAmount));
        const amount = dto.amount
            ? Math.round(parseMoney(dto.amount))
            : totalAmount;

        if (!Number.isFinite(amount) || amount <= 0) {
            apiBadRequest('errors.payment.invalidAmount');
        }

        if (totalAmount > 0 && amount !== totalAmount) {
            apiBadRequest('errors.payment.amountMismatch');
        }

        const payosOrderCode = this.generatePayosOrderCode(order.id);
        let payosResponse: Awaited<
            ReturnType<typeof this.payosService.createPaymentLink>
        >;
        try {
            payosResponse = await this.payosService.createPaymentLink({
                orderCode: payosOrderCode,
                amount,
                description: `${order.orderNumber}`,
                items: this.buildPayosItems(order, amount),
                buyerName: order.customerName,
                buyerEmail: order.customerEmail,
                buyerPhone: order.customerPhone,
                buyerAddress: order.shippingAddress,
                expiredAt: Math.floor(Date.now() / 1000) + 15 * 60,
            });
        } catch (err) {
            this.logger.error({
                msg: 'payment.payos.createLinkFailed',
                orderId: order.id,
                payosOrderCode,
                error: (err as Error).message,
            });
            throw err;
        }

        const payment =
            order.payment && order.payment.id
                ? this.paymentRepository.merge(order.payment, {
                      paymentMethod: dto.paymentMethod,
                      amount,
                      status: PaymentStatusEnum.PENDING,
                      paymentDetails: dto.note || null,
                      gatewayResponse: JSON.stringify(payosResponse),
                      transactionId: payosResponse.paymentLinkId,
                      payosOrderCode,
                      paymentLinkUrl: payosResponse.checkoutUrl,
                      qrCode: payosResponse.qrCode,
                      bankBin: payosResponse.bin,
                      bankAccountName: payosResponse.accountName,
                      bankAccountNumber: payosResponse.accountNumber,
                      paidAt: null,
                  })
                : this.paymentRepository.create({
                      orderId: order.id,
                      paymentMethod: dto.paymentMethod,
                      amount,
                      status: PaymentStatusEnum.PENDING,
                      paymentDetails: dto.note || null,
                      gatewayResponse: JSON.stringify(payosResponse),
                      transactionId: payosResponse.paymentLinkId,
                      payosOrderCode,
                      paymentLinkUrl: payosResponse.checkoutUrl,
                      qrCode: payosResponse.qrCode,
                      bankBin: payosResponse.bin,
                      bankAccountName: payosResponse.accountName,
                      bankAccountNumber: payosResponse.accountNumber,
                  });

        const savedPayment = await this.paymentRepository.save(payment);
        this.logger.log({
            msg: 'payment.created',
            paymentId: savedPayment.id,
            orderId: order.id,
            amount,
            method: dto.paymentMethod,
            payosOrderCode,
        });

        // Cập nhật tình trạng payment của order (vẫn là unpaid cho tới khi hoàn tất)
        await this.orderRepository.update(order.id, {
            paymentStatus: PaymentStatus.UNPAID,
        });

        await this.sendPaymentCreatedEmail(order, savedPayment);

        return savedPayment;
    }

    async findPage(
        userId: string,
        query: PaymentPageQueryDto,
        role?: UserRole,
    ) {
        const page = Math.max(1, Number(query.pageNumber ?? 1) || 1);
        const take = Math.max(
            1,
            Math.min(Number(query.pageSize ?? 10) || 10, 200),
        );
        const skip = (page - 1) * take;

        const qb = this.paymentRepository
            .createQueryBuilder('payment')
            .leftJoinAndSelect('payment.order', 'order')
            .leftJoinAndSelect('order.user', 'user');

        const isAdminViewAll = role === UserRole.ADMIN && !query.userId;
        if (!isAdminViewAll) {
            const targetUserId =
                role === UserRole.ADMIN && query.userId ? query.userId : userId;
            const userUuid = await this.getUserUuid(targetUserId);
            qb.where('user.uuid = :userUuid', { userUuid });
        }

        const orderId =
            query.orderId !== undefined ? Number(query.orderId) : undefined;

        if (orderId !== undefined && !Number.isNaN(orderId)) {
            qb.andWhere('payment.orderId = :orderId', {
                orderId,
            });
        }

        if (query.status) {
            qb.andWhere('payment.status = :status', {
                status: query.status,
            });
        }

        const [items, totalItems] = await qb
            .orderBy('payment.createdAt', 'DESC')
            .skip(skip)
            .take(take)
            .getManyAndCount();

        return {
            items,
            page,
            pageSize: take,
            totalItems,
            totalPages: Math.ceil(totalItems / take),
        };
    }

    async getPaymentStatus(
        paymentId: number,
        userId: string,
        userRole: UserRole,
    ): Promise<Payment & { payosMetadata?: PaymentLink | null }> {
        const payment = await this.paymentRepository.findOne({
            where: { id: paymentId },
            relations: {
                order: true,
            },
        });

        if (!payment) {
            apiNotFound('errors.payment.notFound');
        }

        // Lấy uuid từ userId để so sánh với payment.order.userId (uuid)
        if (userRole !== UserRole.ADMIN) {
            if (!payment.order) {
                apiForbidden('errors.payment.forbiddenAccess');
            }
            const userUuid = await this.getUserUuid(userId);
            if (payment.order.userId !== userUuid) {
                apiForbidden('errors.payment.forbiddenAccess');
            }
        }

        const payosMetadata =
            payment.payosOrderCode || payment.transactionId
                ? await this.payosService.getPaymentLink(
                      payment.payosOrderCode ?? payment.transactionId,
                  )
                : null;

        // Tự động cập nhật payment và order nếu PayOS đã trả về status là PAID
        // nhưng payment trong database chưa được cập nhật
        // PayOS status có thể là: PENDING, CANCELLED, UNDERPAID, EXPIRED, PROCESSING, FAILED
        // Kiểm tra thông qua transactions để xác định đã thanh toán
        if (
            payosMetadata &&
            payment.status !== PaymentStatusEnum.COMPLETED &&
            payosMetadata.transactions &&
            payosMetadata.transactions.length > 0
        ) {
            // Nếu có transaction thì coi như đã thanh toán (PayOS chỉ tạo transaction khi thanh toán thành công)
            await this.syncPaymentStatusFromPayOS(payment, payosMetadata);
        }

        const enrichedPayment = payment as Payment & {
            payosMetadata?: PaymentLink | null;
        };
        enrichedPayment.payosMetadata = payosMetadata;

        // Reload payment để lấy dữ liệu mới nhất sau khi cập nhật
        const updatedPayment = await this.paymentRepository.findOne({
            where: { id: paymentId },
            relations: {
                order: true,
            },
        });

        if (updatedPayment) {
            enrichedPayment.status = updatedPayment.status;
            enrichedPayment.paidAt = updatedPayment.paidAt;
            enrichedPayment.transactionId = updatedPayment.transactionId;
            enrichedPayment.gatewayResponse = updatedPayment.gatewayResponse;
        }

        return enrichedPayment;
    }

    async findOneDetailed(
        paymentId: number,
        userId: string,
        userRole: UserRole,
    ) {
        const userUuid = await this.getUserUuid(userId);

        const qb = this.paymentRepository
            .createQueryBuilder('payment')
            .leftJoinAndSelect('payment.order', 'order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .leftJoinAndSelect('orderItems.product', 'product')
            .leftJoinAndSelect('product.images', 'productImages')
            .leftJoinAndSelect('product.category', 'category')
            .where('payment.id = :paymentId', { paymentId });

        // Nếu không phải ADMIN thì chỉ cho phép xem payment của chính mình
        if (userRole !== UserRole.ADMIN) {
            qb.andWhere('user.uuid = :userUuid', { userUuid });
        }

        const paymentWithOrder = await qb.getOne();

        if (!paymentWithOrder) {
            apiNotFound('errors.payment.notFound');
        }

        const order = paymentWithOrder.order;

        if (!order) {
            apiNotFound('errors.payment.notLinkedToOrder');
        }

        const orderItemsWithDetails = order.orderItems.map((item) => {
            const productDetails = item.product;

            return {
                id: item.id,
                productId: item.productId,
                productName: item.productName,
                productSku: item.productSku,
                productImage: this.supabaseService.toPublicUrl(
                    item.productImage,
                ),
                price: Number(item.price),
                quantity: item.quantity,
                subtotal: Number(item.subtotal),
                createdAt: item.createdAt,
                product: productDetails
                    ? {
                          id: productDetails.id,
                          name: productDetails.name,
                          slug: productDetails.slug,
                          sku: productDetails.sku,
                          shortDescription: productDetails.shortDescription,
                          description: productDetails.description,
                          price: Number(productDetails.price),
                          compareAtPrice: productDetails.compareAtPrice
                              ? Number(productDetails.compareAtPrice)
                              : null,
                          stockQuantity: productDetails.stockQuantity,
                          isActive: productDetails.isActive,
                          isFeatured: productDetails.isFeatured,
                          ratingAverage: Number(productDetails.ratingAverage),
                          reviewCount: productDetails.reviewCount,
                          images: (productDetails.images || []).map((img) => ({
                              id: img.id,
                              imageUrl: this.supabaseService.toPublicUrl(
                                  img.imageUrl,
                              ),
                              altText: img.altText,
                              displayOrder: img.displayOrder,
                              isPrimary: img.isPrimary,
                          })),
                          category: productDetails.category
                              ? {
                                    id: productDetails.category.id,
                                    name: productDetails.category.name,
                                    slug: productDetails.category.slug,
                                }
                              : null,
                          createdAt: productDetails.createdAt,
                          updatedAt: productDetails.updatedAt,
                      }
                    : null,
            };
        });

        return {
            payment: {
                id: paymentWithOrder.id,
                orderId: paymentWithOrder.orderId,
                transactionId: paymentWithOrder.transactionId,
                payosOrderCode: paymentWithOrder.payosOrderCode,
                paymentMethod: paymentWithOrder.paymentMethod,
                amount: Number(paymentWithOrder.amount),
                status: paymentWithOrder.status,
                paymentDetails: paymentWithOrder.paymentDetails,
                gatewayResponse: paymentWithOrder.gatewayResponse,
                paymentLinkUrl: paymentWithOrder.paymentLinkUrl,
                qrCode: paymentWithOrder.qrCode,
                bankBin: paymentWithOrder.bankBin,
                bankAccountNumber: paymentWithOrder.bankAccountNumber,
                bankAccountName: paymentWithOrder.bankAccountName,
                paidAt: paymentWithOrder.paidAt,
                createdAt: paymentWithOrder.createdAt,
                updatedAt: paymentWithOrder.updatedAt,
            },
            order: {
                id: order.id,
                orderNumber: order.orderNumber,
                userId: order.userId,
                subtotal: Number(order.subtotal),
                discountAmount: Number(order.discountAmount),
                shippingFee: Number(order.shippingFee),
                taxAmount: Number(order.taxAmount),
                totalAmount: Number(order.totalAmount),
                status: order.status,
                paymentStatus: order.paymentStatus,
                customerName: order.customerName,
                customerEmail: order.customerEmail,
                customerPhone: order.customerPhone,
                shippingAddress: order.shippingAddress,
                billingAddress: order.billingAddress,
                customerNote: order.customerNote,
                adminNote: order.adminNote,
                confirmedAt: order.confirmedAt,
                shippedAt: order.shippedAt,
                deliveredAt: order.deliveredAt,
                cancelledAt: order.cancelledAt,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
            },
            products: orderItemsWithDetails,
        };
    }

    async markPaymentCompleted(
        paymentId: number,
        _actorId: string,
        dto: UpdatePaymentStatusDto,
    ): Promise<Payment> {
        const payment = await this.paymentRepository.findOne({
            where: { id: paymentId },
            relations: { order: true },
        });

        if (!payment) {
            apiNotFound('errors.payment.notFound');
        }

        if (!payment.order) {
            apiBadRequest('errors.payment.notLinkedToOrder');
        }

        if (payment.status === PaymentStatusEnum.COMPLETED) {
            apiBadRequest('errors.payment.alreadyCompleted');
        }

        payment.status = PaymentStatusEnum.COMPLETED;
        payment.transactionId = dto.transactionId || payment.transactionId;
        payment.gatewayResponse =
            dto.gatewayResponse || payment.gatewayResponse;
        payment.paymentDetails = dto.note || payment.paymentDetails;
        payment.paidAt = new Date();

        // TODO: Đồng bộ trạng thái payment với PayOS nếu cần

        const updatedPayment = await this.paymentRepository.save(payment);
        this.logger.log({
            msg: 'payment.completed',
            paymentId: updatedPayment.id,
            orderId: payment.order.id,
            amount: updatedPayment.amount,
            transactionId: updatedPayment.transactionId,
        });

        await this.orderRepository.update(payment.order.id, {
            paymentStatus: PaymentStatus.PAID,
        });

        await this.reduceInventory(payment.order.id);

        await this.bumpCouponUsage(payment.order.id);

        await this.sendPaymentCompletedEmail(payment.order, updatedPayment);

        return updatedPayment;
    }

    async markPaymentRefunded(
        paymentId: number,
        _actorId: string,
        dto: UpdatePaymentStatusDto,
    ): Promise<Payment> {
        const payment = await this.paymentRepository.findOne({
            where: { id: paymentId },
            relations: { order: true },
        });

        if (!payment) {
            apiNotFound('errors.payment.notFound');
        }

        if (!payment.order) {
            apiBadRequest('errors.payment.notLinkedToOrder');
        }

        if (
            payment.status !== PaymentStatusEnum.COMPLETED &&
            payment.status !== PaymentStatusEnum.REFUNDED
        ) {
            apiBadRequest('errors.payment.refundOnlyCompleted');
        }

        payment.status = PaymentStatusEnum.REFUNDED;
        payment.gatewayResponse =
            dto.gatewayResponse || payment.gatewayResponse;
        payment.paymentDetails = dto.note || payment.paymentDetails;

        // TODO: Gọi API hoàn tiền thực tế qua PayOS

        const updatedPayment = await this.paymentRepository.save(payment);
        this.logger.log({
            msg: 'payment.refunded',
            paymentId: updatedPayment.id,
            orderId: payment.order.id,
            amount: updatedPayment.amount,
        });

        await this.orderRepository.update(payment.order.id, {
            paymentStatus: PaymentStatus.REFUNDED,
        });

        await this.sendPaymentRefundedEmail(payment.order, updatedPayment);

        return updatedPayment;
    }

    async handlePayosWebhook(
        payload: PayosWebhookDto,
    ): Promise<{ success: boolean }> {
        const data = await this.payosService.verifyWebhook(payload);

        this.logger.log({
            msg: 'payment.webhook.received',
            orderCode: data.orderCode,
            code: data.code,
        });

        const payment = await this.paymentRepository.findOne({
            where: { payosOrderCode: data.orderCode },
            relations: { order: true },
        });

        if (!payment) {
            apiNotFound('errors.payment.notFoundWebhook');
        }

        const isPaymentSuccess =
            data.code === '00' ||
            data.code === 'PAYMENT_SUCCESS' ||
            payload.data?.code === '00' ||
            payload.data?.code === 'PAYMENT_SUCCESS';

        if (isPaymentSuccess) {
            if (payment.status !== PaymentStatusEnum.COMPLETED) {
                payment.status = PaymentStatusEnum.COMPLETED;
                payment.transactionId = data.paymentLinkId;
                payment.gatewayResponse = JSON.stringify(payload);
                payment.paidAt = new Date(
                    data.transactionDateTime || new Date(),
                );

                await this.paymentRepository.save(payment);

                this.logger.log({
                    msg: 'payment.webhook.success',
                    paymentId: payment.id,
                    orderId: payment.order.id,
                    paymentLinkId: data.paymentLinkId,
                    orderCode: data.orderCode,
                });

                const order = await this.orderRepository.findOne({
                    where: { id: payment.order.id },
                    relations: { orderItems: true },
                });

                if (!order) {
                    apiNotFound('errors.order.notFound');
                }

                const orderUpdateData: Partial<Order> = {
                    paymentStatus: PaymentStatus.PAID,
                };

                if (order.status === OrderStatus.PENDING) {
                    orderUpdateData.status = OrderStatus.CONFIRMED;
                    orderUpdateData.confirmedAt = new Date();
                }

                await this.orderRepository.update(order.id, orderUpdateData);

                await this.reduceInventory(order.id);

                await this.bumpCouponUsage(order.id);

                await this.sendPaymentCompletedEmail(order, payment);
            }
        } else {
            payment.status = PaymentStatusEnum.FAILED;
            payment.gatewayResponse = JSON.stringify(payload);
            await this.paymentRepository.save(payment);
            await this.orderRepository.update(payment.order.id, {
                paymentStatus: PaymentStatus.UNPAID,
            });
            this.logger.warn({
                msg: 'payment.webhook.failed',
                paymentId: payment.id,
                orderId: payment.order.id,
                orderCode: data.orderCode,
                code: data.code,
            });
        }

        return { success: true };
    }

    private async ensureInventoryAvailable(orderId: number): Promise<void> {
        const orderItems = await this.orderItemRepository.find({
            where: { orderId },
        });

        if (!orderItems || orderItems.length === 0) {
            apiBadRequest('errors.order.noItems');
        }

        const productIds = [
            ...new Set(orderItems.map((item) => item.productId)),
        ];
        const products = await this.productRepository.find({
            where: { id: In(productIds) },
        });
        const productMap = new Map(
            products.map((product) => [product.id, product]),
        );

        const variantIds = orderItems
            .map((item) => item.variantId)
            .filter((id): id is number => id != null);
        const variants =
            variantIds.length > 0
                ? await this.variantRepository.find({
                      where: { id: In(variantIds) },
                  })
                : [];
        const variantMap = new Map(variants.map((v) => [v.id, v]));

        for (const item of orderItems) {
            const product = productMap.get(item.productId);
            if (!product) {
                apiNotFound('errors.product.notFoundById', {
                    productId: item.productId,
                });
            }

            const variant = item.variantId
                ? variantMap.get(item.variantId)
                : null;
            const stockQuantity =
                variant?.stockQuantity ?? product.stockQuantity;
            const label = item.productName || product.name;

            if (stockQuantity < item.quantity) {
                apiBadRequest('errors.product.outOfStock', { label });
            }
        }
    }

    private async syncPaymentStatusFromPayOS(
        payment: Payment,
        payosMetadata: PaymentLink,
    ): Promise<void> {
        if (!payment.order) {
            return;
        }

        payment.status = PaymentStatusEnum.COMPLETED;
        payment.transactionId =
            (payosMetadata as any).paymentLinkId ||
            payosMetadata.id?.toString() ||
            payment.transactionId;
        payment.gatewayResponse = JSON.stringify(payosMetadata);
        // Lấy thời gian từ transaction đầu tiên hoặc dùng thời gian hiện tại
        const firstTransaction = payosMetadata.transactions?.[0];
        payment.paidAt =
            firstTransaction && (firstTransaction as any).createdAt
                ? new Date((firstTransaction as any).createdAt)
                : new Date();

        await this.paymentRepository.save(payment);

        // Lấy order với orderItems để cập nhật
        const order = await this.orderRepository.findOne({
            where: { id: payment.order.id },
            relations: { orderItems: true },
        });

        if (!order) {
            return;
        }

        // Cập nhật order: paymentStatus = PAID
        const orderUpdateData: Partial<Order> = {
            paymentStatus: PaymentStatus.PAID,
        };

        // Cập nhật order status từ PENDING sang CONFIRMED nếu đang là PENDING
        if (order.status === OrderStatus.PENDING) {
            orderUpdateData.status = OrderStatus.CONFIRMED;
            orderUpdateData.confirmedAt = new Date();
        }

        await this.orderRepository.update(order.id, orderUpdateData);

        // Giảm inventory (stock quantity) cho các sản phẩm trong order
        await this.reduceInventory(order.id);

        await this.bumpCouponUsage(order.id);

        // Gửi email thông báo thanh toán thành công
        await this.sendPaymentCompletedEmail(order, payment);
    }

    private async bumpCouponUsage(orderId: number): Promise<void> {
        const order = await this.orderRepository.findOne({
            where: { id: orderId },
            select: ['id', 'couponId'],
        });
        if (!order?.couponId) {
            return;
        }
        await this.couponRepository.increment(
            { id: order.couponId },
            'usedCount',
            1,
        );
    }

    /**
     * Reduce inventory with distributed locking to prevent overselling
     * 
     * Implements UC06.1: Atomic stock check and update with Redis distributed lock
     * 
     * @param orderId Order ID
     * @throws ConflictException if lock cannot be acquired
     * @throws apiBadRequest if insufficient stock
     */
    private async reduceInventory(orderId: number): Promise<void> {
        const orderItems = await this.orderItemRepository.find({
            where: { orderId },
        });

        if (!orderItems || orderItems.length === 0) {
            return;
        }

        const productIds = orderItems.map((item) => item.productId);
        const products = await this.productRepository.find({
            where: { id: In(productIds) },
        });

        const productMap = new Map(
            products.map((product) => [product.id, product]),
        );

        const variantIds = orderItems
            .map((item) => item.variantId)
            .filter((id): id is number => id != null);
        const variants =
            variantIds.length > 0
                ? await this.variantRepository.find({
                      where: { id: In(variantIds) },
                  })
                : [];
        const variantMap = new Map(variants.map((v) => [v.id, v]));

        // Process each item with distributed locking
        for (const item of orderItems) {
            const lockKey = item.variantId
                ? `inventory:lock:variant:${item.variantId}`
                : `inventory:lock:product:${item.productId}`;

            const lockToken = this.lockHelper
                ? await this.lockHelper.acquireLock(lockKey, 10000)
                : 'no-redis'; // Fallback when Redis unavailable

            if (!lockToken && this.lockHelper) {
                this.logger.error({
                    msg: 'inventory.lockFailed',
                    orderId,
                    productId: item.productId,
                    variantId: item.variantId,
                });
                throw new ConflictException(
                    'Product is locked by another transaction. Please try again.',
                );
            }

            try {
                const variant = item.variantId
                    ? variantMap.get(item.variantId)
                    : null;

                if (variant) {
                    // Atomic update with stock validation for variant
                    const result = await this.dataSource
                        .createQueryBuilder()
                        .update(ProductVariant)
                        .set({
                            stockQuantity: () =>
                                `stock_quantity - ${item.quantity}`,
                        })
                        .where('id = :id AND stock_quantity >= :qty', {
                            id: variant.id,
                            qty: item.quantity,
                        })
                        .execute();

                    if (result.affected === 0) {
                        const currentVariant =
                            await this.variantRepository.findOne({
                                where: { id: variant.id },
                            });
                        this.logger.error({
                            msg: 'inventory.insufficientStock',
                            orderId,
                            variantId: variant.id,
                            requested: item.quantity,
                            available: currentVariant?.stockQuantity || 0,
                        });
                        apiBadRequest('errors.product.insufficientStock');
                    }

                    this.logger.log({
                        msg: 'inventory.reduced',
                        orderId,
                        variantId: variant.id,
                        quantity: item.quantity,
                    });
                } else {
                    // Atomic update with stock validation for product
                    const product = productMap.get(item.productId);
                    if (!product) {
                        this.logger.error({
                            msg: 'inventory.productNotFound',
                            orderId,
                            productId: item.productId,
                        });
                        apiNotFound('errors.product.notFound');
                    }

                    const result = await this.dataSource
                        .createQueryBuilder()
                        .update(Product)
                        .set({
                            stockQuantity: () =>
                                `stock_quantity - ${item.quantity}`,
                        })
                        .where('id = :id AND stock_quantity >= :qty', {
                            id: product.id,
                            qty: item.quantity,
                        })
                        .execute();

                    if (result.affected === 0) {
                        const currentProduct =
                            await this.productRepository.findOne({
                                where: { id: product.id },
                            });
                        this.logger.error({
                            msg: 'inventory.insufficientStock',
                            orderId,
                            productId: product.id,
                            requested: item.quantity,
                            available: currentProduct?.stockQuantity || 0,
                        });
                        apiBadRequest('errors.product.insufficientStock');
                    }

                    this.logger.log({
                        msg: 'inventory.reduced',
                        orderId,
                        productId: product.id,
                        quantity: item.quantity,
                    });
                }
            } finally {
                // Always release lock
                if (this.lockHelper && lockToken !== 'no-redis') {
                    await this.lockHelper.releaseLock(lockKey, lockToken);
                }
            }
        }
    }

    private async sendPaymentCreatedEmail(
        order: Order,
        payment: Payment,
    ): Promise<void> {
        if (!order.customerEmail) {
            return;
        }
        await sendEmailSafely(
            async () => {
                await this.emailService.sendEmail({
                    to: order.customerEmail,
                    subject: 'Xác nhận yêu cầu thanh toán',
                    html: this.buildPaymentCreatedEmail(order, payment),
                });
            },
            {
                orderId: order.id,
                userId: order.userId,
                paymentId: payment.id,
                emailType: 'payment_created',
            },
        );
    }

    private async sendPaymentCompletedEmail(
        order: Order,
        payment: Payment,
    ): Promise<void> {
        if (!order.customerEmail) {
            return;
        }
        await sendEmailSafely(
            async () => {
                await this.emailService.sendEmail({
                    to: order.customerEmail,
                    subject: 'Thanh toán thành công',
                    html: this.buildPaymentCompletedEmail(order, payment),
                });
            },
            {
                orderId: order.id,
                userId: order.userId,
                paymentId: payment.id,
                emailType: 'payment_completed',
            },
        );
    }

    private async sendPaymentRefundedEmail(
        order: Order,
        payment: Payment,
    ): Promise<void> {
        if (!order.customerEmail) {
            return;
        }
        await sendEmailSafely(
            async () => {
                await this.emailService.sendEmail({
                    to: order.customerEmail,
                    subject: 'Thông báo hoàn tiền',
                    html: this.buildPaymentRefundedEmail(order, payment),
                });
            },
            {
                orderId: order.id,
                userId: order.userId,
                paymentId: payment.id,
                emailType: 'payment_refunded',
            },
        );
    }

    private buildPaymentCreatedEmail(order: Order, payment: Payment): string {
        const amountNumber = Number(payment.amount);
        const formattedAmount = Number.isFinite(amountNumber)
            ? amountNumber.toLocaleString('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
              })
            : payment.amount;

        return `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Yêu cầu thanh toán đã được tạo</h2>
                <p>Xin chào ${order.customerName || 'quý khách'},</p>
                <p>Chúng tôi đã ghi nhận yêu cầu thanh toán cho đơn hàng <strong>${
                    order.orderNumber
                }</strong>.</p>
                <p><strong>Số tiền:</strong> ${formattedAmount}</p>
                <p><strong>Phương thức:</strong> ${payment.paymentMethod}</p>
                <p>Vui lòng thực hiện thanh toán theo hướng dẫn. Sau khi hệ thống thanh toán xác nhận, chúng tôi sẽ gửi email thông báo.</p>
            </div>
        `;
    }

    private buildPaymentCompletedEmail(order: Order, payment: Payment): string {
        const amountNumber = Number(payment.amount);
        const formattedAmount = Number.isFinite(amountNumber)
            ? amountNumber.toLocaleString('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
              })
            : payment.amount;

        return `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Thanh toán thành công</h2>
                <p>Xin chào ${order.customerName || 'quý khách'},</p>
                <p>Chúng tôi xác nhận thanh toán cho đơn hàng <strong>${
                    order.orderNumber
                }</strong> đã hoàn tất.</p>
                <p><strong>Số tiền:</strong> ${formattedAmount}</p>
                ${
                    payment.transactionId
                        ? `<p><strong>Mã giao dịch:</strong> ${payment.transactionId}</p>`
                        : ''
                }
                <p>Đơn hàng của bạn sẽ được xử lý và giao trong thời gian sớm nhất.</p>
                <p>Cảm ơn bạn đã mua sắm tại cửa hàng!</p>
            </div>
        `;
    }

    private buildPaymentRefundedEmail(order: Order, payment: Payment): string {
        const amountNumber = Number(payment.amount);
        const formattedAmount = Number.isFinite(amountNumber)
            ? amountNumber.toLocaleString('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
              })
            : payment.amount;

        return `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Thông báo hoàn tiền</h2>
                <p>Xin chào ${order.customerName || 'quý khách'},</p>
                <p>Chúng tôi đã tiến hành hoàn tiền cho đơn hàng <strong>${
                    order.orderNumber
                }</strong>.</p>
                <p><strong>Số tiền được hoàn:</strong> ${formattedAmount}</p>
                <p>Thời gian hoàn tiền có thể mất vài ngày tùy thuộc vào ngân hàng hoặc nhà cung cấp dịch vụ thanh toán.</p>
                <p>Nếu bạn cần thêm thông tin, vui lòng liên hệ với chúng tôi.</p>
            </div>
        `;
    }

    async syncPaymentByPayOSCode(
        payosOrderCode: number,
    ): Promise<Payment | null> {
        const payment = await this.paymentRepository.findOne({
            where: { payosOrderCode },
            relations: { order: true },
        });

        if (!payment) {
            return null;
        }

        // Lấy metadata từ PayOS
        const payosMetadata =
            await this.payosService.getPaymentLink(payosOrderCode);

        // Kiểm tra thông qua transactions để xác định đã thanh toán
        if (
            payosMetadata &&
            payment.status !== PaymentStatusEnum.COMPLETED &&
            payosMetadata.transactions &&
            payosMetadata.transactions.length > 0
        ) {
            // Nếu có transaction thì coi như đã thanh toán (PayOS chỉ tạo transaction khi thanh toán thành công)
            await this.syncPaymentStatusFromPayOS(payment, payosMetadata);
            return await this.paymentRepository.findOne({
                where: { id: payment.id },
                relations: { order: true },
            });
        }

        return payment;
    }

    private generatePayosOrderCode(orderId: number): number {
        const timestamp = Date.now().toString().slice(-8);
        const random = Math.floor(Math.random() * 1000)
            .toString()
            .padStart(3, '0');
        const raw = `${orderId}${timestamp}${random}`;
        return Number(raw.slice(-15));
    }
}
