import { Injectable, Logger } from '@nestjs/common';
import { apiBadRequest, apiNotFound } from '../../shared/helpers/api-i18n';
import { GuestService } from '../guest/guest.service';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource, SelectQueryBuilder, In, EntityManager } from 'typeorm';
import { Order } from '../order/entities/order.entity';
import { Coupon } from '../coupon/entities/coupon.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { Product } from '../product/entities/product.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { OrderStatusHistory } from '../order/entities/order-status-history.entity';
import { Payment, PaymentStatusEnum, PaymentMethod } from '../payment/entities/payment.entity';
import { User } from '../user/entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { AddOrderItemDto } from './dto/add-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { OrderStatus, PaymentStatus, UserRole } from '../../shared/types/enums';
import { OrderPageQueryDto } from './dto/order-page-query.dto';
import { CouponService } from '../coupon/coupon.service';
import {
    parseMoney,
    resolveVariantUnitPrice,
} from '../../shared/utils/product-price.util';
import { SupabaseService } from '../supabase/supabase.service';
import {
    canTransition,
    getTransitionErrorMessage,
    getCancellationErrorMessage,
    requiresStockRestoration,
} from './order-state-machine';

@Injectable()
export class OrderService {
    private readonly logger = new Logger(OrderService.name);

    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        @InjectRepository(OrderItem)
        private readonly orderItemRepository: Repository<OrderItem>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(ProductVariant)
        private readonly variantRepository: Repository<ProductVariant>,
        @InjectRepository(OrderStatusHistory)
        private readonly orderStatusHistoryRepository: Repository<OrderStatusHistory>,
        @InjectRepository(Payment)
        private readonly paymentRepository: Repository<Payment>,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectDataSource()
        private readonly dataSource: DataSource,
        private readonly couponService: CouponService,
        private readonly guestService: GuestService,
        private readonly supabaseService: SupabaseService,
    ) {}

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

    private async syncOrderSequence(): Promise<void> {
        try {
            // Lấy giá trị id lớn nhất hiện tại
            const result = await this.orderRepository
                .createQueryBuilder('order')
                .select('MAX(order.id)', 'maxId')
                .getRawOne();

            const maxId = result?.maxId ? parseInt(result.maxId, 10) : 0;
            if (maxId === 0) {
                // Nếu không có record nào, không cần sync
                return;
            }

            const nextId = maxId + 1;

            // Tìm sequence name từ database
            // PostgreSQL convention: {table_name}_{column_name}_seq
            const sequenceQuery = `
                SELECT sequencename
                FROM pg_sequences
                WHERE schemaname = 'public'
                AND sequencename LIKE 'orders%id%seq'
                LIMIT 1
            `;

            const sequenceResult = await this.dataSource.query(sequenceQuery);
            const sequenceName =
                sequenceResult && sequenceResult.length > 0
                    ? sequenceResult[0].sequencename
                    : 'orders_id_seq';

            // Reset sequence về giá trị tiếp theo
            // setval với false nghĩa là giá trị tiếp theo sẽ là nextId (không phải nextId + 1)
            await this.dataSource.query(`SELECT setval($1, $2, false)`, [
                sequenceName,
                nextId,
            ]);
        } catch (syncError) {
            // Nếu có lỗi, bỏ qua - TypeORM sẽ tự động xử lý khi tạo record mới
            // Lỗi này không ảnh hưởng đến chức năng chính
            this.logger.warn(`Could not sync order sequence: ${syncError}`);
        }
    }

    private generateOrderNumber(): string {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0');
        return `ORD-${timestamp}-${random}`;
    }

    private async countPaidOrdersWithCoupon(
        userUuid: string,
        couponId: number,
    ): Promise<number> {
        return this.orderRepository.count({
            where: {
                userId: userUuid,
                couponId,
                paymentStatus: PaymentStatus.PAID,
            },
        });
    }

    private resolveDiscountForCoupon(coupon: Coupon, subtotal: number): number {
        try {
            this.couponService.assertCouponBasics(coupon);
            this.couponService.assertSubtotalMeetsMinimum(coupon, subtotal);
        } catch {
            return 0;
        }
        return this.couponService.computeDiscountAmount(coupon, subtotal);
    }

    private async calculateOrderTotals(orderId: number): Promise<void> {
        const order = await this.orderRepository.findOne({
            where: { id: orderId },
            relations: { orderItems: true, coupon: true },
        });

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        let subtotal = 0;
        for (const item of order.orderItems) {
            subtotal += Number(item.subtotal);
        }

        const shippingFee = Number(order.shippingFee) || 0;
        const taxAmount = Number(order.taxAmount) || 0;

        let discountAmount = 0;
        if (order.couponId && order.coupon) {
            discountAmount = this.resolveDiscountForCoupon(
                order.coupon,
                subtotal,
            );
        }

        const totalAmount = subtotal - discountAmount + shippingFee + taxAmount;

        await this.orderRepository.update(orderId, {
            subtotal: subtotal,
            discountAmount,
            totalAmount: totalAmount > 0 ? totalAmount : 0,
        });
    }

    /**
     * Restore stock quantities when order is cancelled or refunded
     * 
     * Implements UC07.3 (User cancel order) and UC11.2 (Admin cancel order)
     * 
     * @param order Order entity with order items
     * @throws apiNotFound if product/variant not found
     */
    private async restoreStock(order: Order): Promise<void> {
        if (!order.orderItems || order.orderItems.length === 0) {
            return;
        }

        const productIds = order.orderItems.map((item) => item.productId);
        const products = await this.productRepository.find({
            where: { id: In(productIds) },
        });

        const productMap = new Map(
            products.map((product) => [product.id, product]),
        );

        const variantIds = order.orderItems
            .map((item) => item.variantId)
            .filter((id): id is number => id != null);
        const variants =
            variantIds.length > 0
                ? await this.variantRepository.find({
                      where: { id: In(variantIds) },
                  })
                : [];
        const variantMap = new Map(variants.map((v) => [v.id, v]));

        // Restore stock for each item
        for (const item of order.orderItems) {
            if (item.variantId) {
                const variant = variantMap.get(item.variantId);
                if (variant) {
                    await this.variantRepository.increment(
                        { id: variant.id },
                        'stockQuantity',
                        item.quantity,
                    );
                    this.logger.log({
                        msg: 'stock.restored',
                        orderId: order.id,
                        variantId: variant.id,
                        quantity: item.quantity,
                    });
                }
            } else {
                const product = productMap.get(item.productId);
                if (product) {
                    await this.productRepository.increment(
                        { id: product.id },
                        'stockQuantity',
                        item.quantity,
                    );
                    this.logger.log({
                        msg: 'stock.restored',
                        orderId: order.id,
                        productId: product.id,
                        quantity: item.quantity,
                    });
                }
            }
        }

        this.logger.log({
            msg: 'order.stockRestored',
            orderId: order.id,
            itemCount: order.orderItems.length,
        });
    }

    /**
     * Give back a coupon's usage slot when a paid order that used it is
     * cancelled or refunded.
     *
     * Implements UC07.3 / UC11.2: `PaymentService.bumpCouponUsage` only
     * increments `coupon.usedCount` once a payment actually completes (see
     * `markPaymentCompleted` / `handlePayosWebhook`). Cancelling an order
     * before that point never bumped the counter, so there is nothing to
     * restore - hence the `paymentStatus === PAID` guard below, not just
     * "had a coupon".
     *
     * @param order Order snapshot fetched before this cancellation's own
     * status update, so `paymentStatus` reflects its state prior to the
     * cancellation.
     * @param manager Transaction manager the caller is already inside, so
     * this update is atomic with the status change and stock restoration.
     */
    private async restoreCouponUsage(
        order: Order,
        manager: EntityManager,
    ): Promise<void> {
        if (!order.couponId || order.paymentStatus !== PaymentStatus.PAID) {
            return;
        }

        await manager
            .createQueryBuilder()
            .update(Coupon)
            .set({ usedCount: () => '"used_count" - 1' })
            .where('id = :id', { id: order.couponId })
            .andWhere('used_count > 0')
            .execute();

        this.logger.log({
            msg: 'coupon.usageRestored',
            orderId: order.id,
            couponId: order.couponId,
        });
    }

    async create(userId: string, dto: CreateOrderDto): Promise<Order> {
        // Đồng bộ sequence trước khi tạo order để tránh lỗi duplicate key
        await this.syncOrderSequence();

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const orderNumber = this.generateOrderNumber();

        let resolvedCouponId: number | null = dto.couponId ?? null;
        if (dto.couponCode?.trim()) {
            const c = await this.couponService.findByCode(dto.couponCode);
            if (!c) {
                apiBadRequest('errors.coupon.notExists');
            }
            resolvedCouponId = c.id;
        }

        const orderData: Partial<Order> = {
            userId: userUuid,
            orderNumber,
            subtotal: 0,
            discountAmount: 0,
            shippingFee: 0,
            taxAmount: 0,
            totalAmount: 0,
            status: OrderStatus.PENDING,
            paymentStatus: PaymentStatus.UNPAID,
            customerName: dto.customerName || '',
            customerEmail: dto.customerEmail || '',
            customerPhone: dto.customerPhone || '',
            shippingAddress: dto.shippingAddress || '',
            billingAddress: dto.billingAddress || dto.shippingAddress || '',
            customerNote: dto.customerNote || null,
            couponId: resolvedCouponId,
        };

        const order = this.orderRepository.create(orderData);
        const savedOrder = await this.orderRepository.save(order);

        this.logger.log({
            msg: 'order.created',
            orderId: savedOrder.id,
            orderNumber,
            userId,
        });

        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.setGuestCartOrderId(userId, savedOrder.id);
        }

        // Tạo order status history
        await this.createStatusHistory(
            savedOrder.id,
            userUuid,
            OrderStatus.PENDING,
        );

        // Nếu có items, thêm vào order
        if (dto.items && dto.items.length > 0) {
            for (const itemDto of dto.items) {
                await this.addOrderItem(savedOrder.id, userId, itemDto);
            }
        }

        return this.findOne(savedOrder.id, userId);
    }

    private async createStatusHistory(
        orderId: number,
        userUuid: string,
        status: OrderStatus,
        note?: string,
    ): Promise<OrderStatusHistory> {
        const history = this.orderStatusHistoryRepository.create({
            orderId,
            userId: userUuid,
            status,
            note: note || null,
        });
        return await this.orderStatusHistoryRepository.save(history);
    }

    /**
     * Phân trang theo đơn hàng (không LIMIT trên join one-to-many).
     * Tránh mất orderItems / đếm sai total khi order có nhiều dòng con.
     */
    private async paginateOrders(
        configure: (qb: SelectQueryBuilder<Order>) => SelectQueryBuilder<Order>,
        skip: number,
        take: number,
        relations: {
            user?: boolean;
            coupon?: boolean;
            orderItems?: boolean;
            statusHistory?: boolean;
        },
    ): Promise<{ items: Order[]; totalItems: number }> {
        const filteredQb = configure(
            this.orderRepository.createQueryBuilder('order'),
        );

        const totalItems = await filteredQb.clone().getCount();

        const idRows = await filteredQb
            .clone()
            .select('order.id', 'id')
            .orderBy('order.createdAt', 'DESC')
            .offset(skip)
            .limit(take)
            .getRawMany<{ id: number | string }>();

        const orderIds = idRows.map((row) => Number(row.id));
        if (!orderIds.length) {
            return { items: [], totalItems };
        }

        const loadQb = this.orderRepository
            .createQueryBuilder('order')
            .where('order.id IN (:...orderIds)', { orderIds });

        if (relations.user) {
            loadQb.leftJoinAndSelect('order.user', 'user');
        }
        if (relations.coupon) {
            loadQb.leftJoinAndSelect('order.coupon', 'coupon');
        }
        if (relations.orderItems) {
            loadQb
                .leftJoinAndSelect('order.orderItems', 'orderItems')
                .leftJoinAndSelect('orderItems.product', 'product')
                .leftJoinAndSelect('orderItems.variant', 'variant');
        }
        if (relations.statusHistory) {
            loadQb
                .leftJoinAndSelect('order.statusHistory', 'statusHistory')
                .leftJoinAndSelect('statusHistory.user', 'statusHistoryUser');
        }

        const loaded = await loadQb.getMany();
        const byId = new Map(loaded.map((order) => [order.id, order]));

        return {
            items: orderIds
                .map((id) => byId.get(id))
                .filter((order): order is Order => order != null),
            totalItems,
        };
    }

    private quotedSqlAlias(alias: string): string {
        return `"${alias.replace(/"/g, '""')}"`;
    }

    private excludeDraftCartOrdersFilter(
        qb: SelectQueryBuilder<Order>,
        alias = 'order',
    ): SelectQueryBuilder<Order> {
        const activePaymentStatuses = [
            PaymentStatusEnum.PENDING,
            PaymentStatusEnum.PROCESSING,
            PaymentStatusEnum.COMPLETED,
        ];
        const o = this.quotedSqlAlias(alias);

        return qb.andWhere(
            `NOT (
                ${o}.status = :pendingStatus
                AND ${o}.payment_status = :unpaidStatus
                AND (${o}.customer_name IS NULL OR TRIM(${o}.customer_name) = '')
                AND NOT EXISTS (
                    SELECT 1 FROM payments p
                    WHERE p.order_id = ${o}.id
                    AND p.status IN (:...activePaymentStatuses)
                )
            )`,
            {
                pendingStatus: OrderStatus.PENDING,
                unpaidStatus: PaymentStatus.UNPAID,
                activePaymentStatuses,
            },
        );
    }

    async findAll(userId: string): Promise<Order[]> {
        if (this.guestService.isGuestUserId(userId)) {
            const cartId = await this.guestService.getGuestCartOrderId(userId);
            if (!cartId) {
                return [];
            }
            try {
                const one = await this.findOne(cartId, userId);
                return [one];
            } catch {
                return [];
            }
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        return await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .leftJoinAndSelect('orderItems.product', 'product')
            .leftJoinAndSelect('orderItems.variant', 'variant')
            .leftJoinAndSelect('order.coupon', 'coupon')
            .leftJoinAndSelect('order.statusHistory', 'statusHistory')
            .where('user.uuid = :userUuid', { userUuid })
            .orderBy('order.createdAt', 'DESC')
            .getMany();
    }

    async findPage(userId: string, query: OrderPageQueryDto, role?: UserRole) {
        const page = Math.max(1, Number(query.pageNumber ?? 1) || 1);
        const take = Math.max(
            1,
            Math.min(Number(query.pageSize ?? 10) || 10, 200),
        );

        if (this.guestService.isGuestUserId(userId)) {
            const cartId = await this.guestService.getGuestCartOrderId(userId);
            const items: Order[] = [];
            if (cartId) {
                try {
                    items.push(await this.findOne(cartId, userId));
                } catch {
                    /* giỏ không còn */
                }
            }
            return {
                items,
                page: 1,
                pageSize: take,
                totalItems: items.length,
                totalPages: items.length > 0 ? 1 : 0,
            };
        }

        const skip = (page - 1) * take;

        const isAdminViewAll = role === UserRole.ADMIN && !query.userId;
        let filterUserUuid: string | undefined;
        if (!isAdminViewAll) {
            const targetUserId =
                role === UserRole.ADMIN && query.userId ? query.userId : userId;
            filterUserUuid = await this.getUserUuid(targetUserId);
        }

        const couponId =
            query.couponId !== undefined ? Number(query.couponId) : undefined;

        const { items, totalItems } = await this.paginateOrders(
            (qb) => {
                if (filterUserUuid) {
                    qb.leftJoin('order.user', 'user').where(
                        'user.uuid = :userUuid',
                        { userUuid: filterUserUuid },
                    );
                }
                if (couponId !== undefined && !Number.isNaN(couponId)) {
                    qb.andWhere('order.couponId = :couponId', { couponId });
                }
                return qb;
            },
            skip,
            take,
            {
                user: true,
                coupon: true,
                orderItems: true,
                statusHistory: true,
            },
        );

        return {
            items,
            page,
            pageSize: take,
            totalItems,
            totalPages: Math.ceil(totalItems / take),
        };
    }

    /**
     * Đơn đã đặt (loại giỏ nháp): không hiển thị đơn pending + chưa thanh toán
     * khi chưa có thông tin người nhận và chưa có giao dịch thanh toán đang/hoàn tất.
     */
    async findOrderHistory(
        userId: string,
        pageNumber = 1,
        pageSize = 10,
    ): Promise<{
        items: Order[];
        page: number;
        pageSize: number;
        totalItems: number;
        totalPages: number;
    }> {
        const page = Math.max(1, Number(pageNumber) || 1);
        const take = Math.max(1, Math.min(Number(pageSize) || 10, 100));

        if (this.guestService.isGuestUserId(userId)) {
            return {
                items: [],
                page,
                pageSize: take,
                totalItems: 0,
                totalPages: 0,
            };
        }

        const userUuid = await this.getUserUuid(userId);
        const skip = (page - 1) * take;

        const { items, totalItems } = await this.paginateOrders(
            (qb) =>
                this.excludeDraftCartOrdersFilter(
                    qb
                        .leftJoin('order.user', 'user')
                        .where('user.uuid = :userUuid', { userUuid }),
                ),
            skip,
            take,
            {
                coupon: true,
                orderItems: true,
                statusHistory: true,
            },
        );

        return {
            items,
            page,
            pageSize: take,
            totalItems,
            totalPages: Math.ceil(totalItems / take) || 0,
        };
    }

    async findCurrentCart(userId: string): Promise<Order | null> {
        const cartRelations = {
            orderItems: { product: true, variant: true },
            coupon: true,
        } as const;

        if (this.guestService.isGuestUserId(userId)) {
            const orderId = await this.guestService.getGuestCartOrderId(userId);
            if (!orderId) {
                return null;
            }
            const pool = await this.guestService.getPoolUserUuid();
            const order = await this.orderRepository.findOne({
                where: {
                    id: orderId,
                    userId: pool,
                    status: OrderStatus.PENDING,
                    paymentStatus: PaymentStatus.UNPAID,
                },
                relations: cartRelations,
            });
            return this.reloadCartIfPricesRefreshed(order, cartRelations);
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .leftJoinAndSelect('orderItems.product', 'product')
            .leftJoinAndSelect('orderItems.variant', 'variant')
            .leftJoinAndSelect('order.coupon', 'coupon')
            .where('user.uuid = :userUuid', { userUuid })
            .andWhere('order.status = :status', { status: OrderStatus.PENDING })
            .andWhere('order.paymentStatus = :paymentStatus', {
                paymentStatus: PaymentStatus.UNPAID,
            })
            .orderBy('order.createdAt', 'DESC')
            .getOne();

        return this.reloadCartIfPricesRefreshed(order, cartRelations);
    }

    private async reloadCartIfPricesRefreshed(
        order: Order | null,
        relations: {
            orderItems: { product: boolean; variant: boolean };
            coupon: boolean;
        },
    ): Promise<Order | null> {
        if (!order?.orderItems?.length) {
            return order;
        }

        const refreshed = await this.refreshPendingOrderItemPrices(order);
        const finalOrder = refreshed
            ? await this.orderRepository.findOne({
                  where: { id: order.id },
                  relations,
              })
            : order;

        return this.withPublicImageUrls(finalOrder);
    }

    /**
     * Converts each cart line's stored Supabase storage path into a public
     * URL before the cart response reaches the client.
     *
     * `OrderItem.productImage` is persisted as a bare storage path (see
     * `create()` / `addOrderItem()`, which call
     * `SupabaseService.toStoragePath`), the same representation
     * `findOneDetailed` already resolves via `toPublicUrl`.
     * `findCurrentCart` previously skipped this step and returned the raw
     * path, which the frontend fed straight into `next/image`'s `src` -
     * that component requires an absolute URL and throws
     * `Failed to construct 'URL': Invalid URL` on a bare path such as
     * `product-2/foo.jpg`.
     */
    private withPublicImageUrls(order: Order | null): Order | null {
        if (!order?.orderItems?.length) {
            return order;
        }

        for (const item of order.orderItems) {
            item.productImage = this.supabaseService.toPublicUrl(
                item.productImage,
            );
        }

        return order;
    }

    private async refreshPendingOrderItemPrices(
        order: Order,
    ): Promise<boolean> {
        let changed = false;

        for (const item of order.orderItems) {
            const product = await this.productRepository.findOne({
                where: { id: item.productId },
            });
            if (!product) {
                continue;
            }

            let variant: ProductVariant = null;
            if (item.variantId) {
                variant = await this.variantRepository.findOne({
                    where: { id: item.variantId, productId: item.productId },
                    relations: {
                        optionValues: { optionValue: true },
                    },
                });
            }

            const expectedPrice = resolveVariantUnitPrice(product, variant);
            if (parseMoney(item.price) === expectedPrice) {
                continue;
            }

            await this.orderItemRepository.update(item.id, {
                price: expectedPrice,
                subtotal: expectedPrice * item.quantity,
            });
            changed = true;
        }

        if (changed) {
            await this.calculateOrderTotals(order.id);
        }

        return changed;
    }

    async syncPendingOrderPricing(orderId: number): Promise<Order> {
        const order = await this.orderRepository.findOne({
            where: { id: orderId, status: OrderStatus.PENDING },
            relations: { orderItems: true, coupon: true, payment: true },
        });

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        if (order.orderItems?.length) {
            await this.refreshPendingOrderItemPrices(order);
            await this.calculateOrderTotals(orderId);
        }

        const synced = await this.orderRepository.findOne({
            where: { id: orderId },
            relations: { orderItems: true, coupon: true, payment: true },
        });

        if (!synced) {
            apiNotFound('errors.order.notFound');
        }

        return synced;
    }

    async findOne(
        orderId: number,
        userId: string,
        userRole?: UserRole,
    ): Promise<Order> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        const qb = this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .leftJoinAndSelect('orderItems.product', 'product')
            .leftJoinAndSelect('orderItems.variant', 'variant')
            .leftJoinAndSelect('order.coupon', 'coupon')
            .leftJoinAndSelect('order.statusHistory', 'statusHistory')
            .leftJoinAndSelect('statusHistory.user', 'statusHistoryUser')
            .where('order.id = :orderId', { orderId });

        if (userRole !== UserRole.ADMIN) {
            const userUuid = await this.getUserUuid(userId);
            qb.andWhere('user.uuid = :userUuid', { userUuid });
        }

        const order = await qb.getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        return order;
    }

    async findOneDetailed(
        orderId: number,
        userId: string,
        userRole?: UserRole,
    ) {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        const qb = this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .leftJoinAndSelect('orderItems.product', 'product')
            .leftJoinAndSelect('orderItems.variant', 'variant')
            .leftJoinAndSelect('product.images', 'productImages')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('order.coupon', 'coupon')
            .leftJoinAndSelect('order.statusHistory', 'statusHistory')
            .leftJoinAndSelect('statusHistory.user', 'statusHistoryUser')
            .where('order.id = :orderId', { orderId });

        if (userRole !== UserRole.ADMIN) {
            const userUuid = await this.getUserUuid(userId);
            qb.andWhere('user.uuid = :userUuid', { userUuid });
        }

        const order = await qb
            .orderBy('statusHistory.createdAt', 'ASC')
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Lấy thông tin payment
        const payment = await this.paymentRepository.findOne({
            where: { orderId: orderId },
        });

        // Chuẩn bị dữ liệu trả về
        const orderItemsWithDetails = await Promise.all(
            order.orderItems.map(async (item) => {
                // Lấy thông tin chi tiết product với images và category
                const productDetails = await this.productRepository.findOne({
                    where: { id: item.productId },
                    relations: {
                        images: true,
                        category: true,
                    },
                });

                return {
                    id: item.id,
                    productId: item.productId,
                    productName: item.productName,
                    productSku: item.productSku,
                    productImage: this.supabaseService.toPublicUrl(
                        item.productImage,
                    ),
                    variantId: item.variantId,
                    variantTitle: item.variantTitle,
                    optionSnapshot: item.optionSnapshot ?? [],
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
                              stockQuantity:
                                  item.variant?.stockQuantity ??
                                  productDetails.stockQuantity,
                              isActive: productDetails.isActive,
                              isFeatured: productDetails.isFeatured,
                              ratingAverage: Number(
                                  productDetails.ratingAverage,
                              ),
                              reviewCount: productDetails.reviewCount,
                              images: (productDetails.images ?? []).map(
                                  (img) => ({
                                      id: img.id,
                                      imageUrl:
                                          this.supabaseService.toPublicUrl(
                                              img.imageUrl,
                                          ),
                                      altText: img.altText,
                                      displayOrder: img.displayOrder,
                                      isPrimary: img.isPrimary,
                                  }),
                              ),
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
            }),
        );

        // Chuẩn bị workflow (status history)
        const workflow = order.statusHistory.map((history) => ({
            id: history.id,
            status: history.status,
            note: history.note,
            createdAt: history.createdAt,
            user: history.user
                ? {
                      id: history.user.id,
                      name: history.user.name,
                      email: history.user.email,
                  }
                : null,
        }));

        return {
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
                coupon: order.coupon
                    ? {
                          id: order.coupon.id,
                          code: order.coupon.code,
                          discountType: order.coupon.discountType,
                          discountValue: Number(order.coupon.discountValue),
                      }
                    : null,
            },
            products: orderItemsWithDetails,
            payment: payment
                ? {
                      id: payment.id,
                      transactionId: payment.transactionId,
                      payosOrderCode: payment.payosOrderCode,
                      paymentMethod: payment.paymentMethod,
                      amount: Number(payment.amount),
                      status: payment.status,
                      paymentDetails: payment.paymentDetails,
                      gatewayResponse: payment.gatewayResponse,
                      paymentLinkUrl: payment.paymentLinkUrl,
                      qrCode: payment.qrCode,
                      bankBin: payment.bankBin,
                      bankAccountNumber: payment.bankAccountNumber,
                      bankAccountName: payment.bankAccountName,
                      paidAt: payment.paidAt,
                      createdAt: payment.createdAt,
                      updatedAt: payment.updatedAt,
                  }
                : null,
            workflow: workflow,
        };
    }

    async update(
        orderId: number,
        userId: string,
        dto: UpdateOrderDto,
    ): Promise<Order> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const updateData: Partial<Order> = {};

        if (dto.customerName !== undefined)
            updateData.customerName = dto.customerName;
        if (dto.customerEmail !== undefined)
            updateData.customerEmail = dto.customerEmail;
        if (dto.customerPhone !== undefined)
            updateData.customerPhone = dto.customerPhone;
        if (dto.shippingAddress !== undefined)
            updateData.shippingAddress = dto.shippingAddress;
        if (dto.billingAddress !== undefined)
            updateData.billingAddress = dto.billingAddress;
        if (dto.customerNote !== undefined)
            updateData.customerNote = dto.customerNote;
        if (dto.adminNote !== undefined) updateData.adminNote = dto.adminNote;
        if (dto.couponId !== undefined) updateData.couponId = dto.couponId;
        if (dto.subtotal !== undefined) updateData.subtotal = dto.subtotal;
        if (dto.discountAmount !== undefined)
            updateData.discountAmount = dto.discountAmount;
        if (dto.shippingFee !== undefined)
            updateData.shippingFee = dto.shippingFee;
        if (dto.taxAmount !== undefined) updateData.taxAmount = dto.taxAmount;
        if (dto.totalAmount !== undefined)
            updateData.totalAmount = dto.totalAmount;
        if (dto.status !== undefined) {
            updateData.status = dto.status;
            await this.createStatusHistory(orderId, userUuid, dto.status);
            this.logger.log({
                msg: 'order.statusChanged',
                orderId,
                status: dto.status,
                userId,
            });
        }
        if (dto.paymentStatus !== undefined)
            updateData.paymentStatus = dto.paymentStatus;

        await this.orderRepository.update(orderId, updateData);

        // Nếu có thay đổi về items, tính toán lại tổng tiền
        if (dto.subtotal === undefined && dto.totalAmount === undefined) {
            await this.calculateOrderTotals(orderId);
        }

        return this.findOne(orderId, userId);
    }

    /**
     * Update order status by admin with state machine validation
     * 
     * Implements UC11.1 (Admin order management) and UC11.2 (Stock restoration on cancel)
     * 
     * @param orderId Order ID
     * @param adminUserId Admin user ID
     * @param dto Update status DTO
     * @returns Updated order
     * @throws apiBadRequest if state transition is invalid
     */
    async updateStatusByAdmin(
        orderId: number,
        adminUserId: string,
        dto: UpdateOrderStatusDto,
    ): Promise<Order> {
        const order = await this.orderRepository.findOne({
            where: { id: orderId },
            relations: ['orderItems'],
        });
        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Validate state transition using state machine
        if (!canTransition(order.status, dto.status)) {
            this.logger.warn({
                msg: 'order.invalidStateTransition',
                orderId,
                from: order.status,
                to: dto.status,
                adminUserId,
            });
            apiBadRequest('errors.order.invalidStateTransition', {
                from: order.status,
                to: dto.status,
            });
        }

        const userUuid = await this.getUserUuid(adminUserId);
        const updateData: Partial<Order> = { status: dto.status };

        // Set timestamp based on new status
        if (dto.status === OrderStatus.CANCELLED) {
            updateData.cancelledAt = new Date();
        } else if (dto.status === OrderStatus.DELIVERED) {
            updateData.deliveredAt = new Date();
        } else if (dto.status === OrderStatus.SHIPPING) {
            updateData.shippedAt = new Date();
        }

        if (dto.paymentStatus !== undefined) {
            updateData.paymentStatus = dto.paymentStatus;
        }
        if (dto.adminNote !== undefined) {
            updateData.adminNote = dto.adminNote;
        }

        // UC11.1: a COD order moving to DELIVERED has no online payment
        // step, so nothing else ever marks it PAID. Auto-complete the
        // matching COD payment row and reflect PAID on the order, unless
        // the admin explicitly set `paymentStatus` in this same request
        // (an explicit admin choice always wins over this default).
        let autoCompleteCodPayment = false;
        if (
            dto.status === OrderStatus.DELIVERED &&
            dto.paymentStatus === undefined
        ) {
            const codPayment = await this.paymentRepository.findOne({
                where: { orderId },
            });
            if (
                codPayment &&
                codPayment.paymentMethod === PaymentMethod.COD &&
                codPayment.status !== PaymentStatusEnum.COMPLETED
            ) {
                autoCompleteCodPayment = true;
                updateData.paymentStatus = PaymentStatus.PAID;
            }
        }

        // Use transaction to ensure atomicity of status update and stock restoration
        await this.dataSource.transaction(async (manager) => {
            await manager.update(Order, { id: orderId }, updateData);

            if (autoCompleteCodPayment) {
                await manager.update(
                    Payment,
                    { orderId },
                    { status: PaymentStatusEnum.COMPLETED, paidAt: new Date() },
                );
                this.logger.log({
                    msg: 'payment.codAutoCompletedOnDelivery',
                    orderId,
                });
            }

            // Restore stock if transitioning to cancellation or refund state
            if (requiresStockRestoration(dto.status)) {
                // Load full order with items for stock restoration
                const fullOrder = await manager.findOne(Order, {
                    where: { id: orderId },
                    relations: ['orderItems'],
                });

                if (fullOrder) {
                    await this.restoreStock(fullOrder);
                }

                // UC11.2: give back the coupon usage slot. `order` is the
                // pre-update snapshot fetched above, so its `paymentStatus`
                // still reflects whether usage was ever bumped at all.
                await this.restoreCouponUsage(order, manager);

                this.logger.log({
                    msg: 'order.cancelled',
                    orderId,
                    status: dto.status,
                    adminUserId,
                    stockRestored: true,
                });
            }

            // Create status history
            await this.createStatusHistory(orderId, userUuid, dto.status, dto.adminNote);
        });

        return this.orderRepository.findOne({
            where: { id: orderId },
            relations: [
                'orderItems',
                'orderItems.product',
                'orderItems.variant',
                'user',
            ],
        }) as Promise<Order>;
    }

    async remove(
        orderId: number,
        userId: string,
    ): Promise<{ success: boolean }> {
        const order = await this.findOne(orderId, userId);

        // Chỉ cho phép xóa order ở trạng thái PENDING
        if (order.status !== OrderStatus.PENDING) {
            apiBadRequest('errors.order.onlyPendingDeletable');
        }

        await this.orderRepository.softDelete(orderId);
        this.logger.log({ msg: 'order.deleted', orderId, userId });

        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.clearGuestCartMapping(userId);
        }

        return { success: true };
    }

    /**
     * Cancel order by user with stock restoration
     * 
     * Implements UC07.3: User cancels order and stock is restored
     * 
     * @param orderId Order ID
     * @param userId User ID
     * @returns Success indicator
     * @throws apiBadRequest if order cannot be cancelled (wrong state)
     */
    async cancelOrder(
        orderId: number,
        userId: string,
    ): Promise<{ success: boolean; message: string }> {
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .where('order.id = :orderId', { orderId })
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Verify ownership (unless guest)
        if (!this.guestService.isGuestUserId(userId)) {
            const userUuid = await this.getUserUuid(userId);
            if (order.userId !== userUuid) {
                apiBadRequest('errors.order.notYours');
            }
        } else {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        // Validate state transition
        if (!canTransition(order.status, OrderStatus.CANCELLED)) {
            this.logger.warn({
                msg: 'order.cannotCancel',
                orderId,
                status: order.status,
                userId,
            });
            apiBadRequest('errors.order.cannotCancelStatus', {
                status: order.status,
            });
        }

        const userUuid = await this.getUserUuid(userId);

        // Use transaction for atomicity
        await this.dataSource.transaction(async (manager) => {
            // Update order status
            await manager.update(Order, { id: orderId }, {
                status: OrderStatus.CANCELLED,
                cancelledAt: new Date(),
            });

            // Restore stock
            if (order.orderItems && order.orderItems.length > 0) {
                await this.restoreStock(order);
            }

            // UC07.3: give back the coupon usage slot if this order's
            // payment had already completed before the user cancelled it.
            await this.restoreCouponUsage(order, manager);

            // Create status history
            await this.createStatusHistory(
                orderId,
                userUuid,
                OrderStatus.CANCELLED,
                'Cancelled by user',
            );
        });

        this.logger.log({
            msg: 'order.cancelledByUser',
            orderId,
            userId,
            itemCount: order.orderItems?.length || 0,
        });

        return {
            success: true,
            message: 'Order cancelled successfully. Stock has been restored.',
        };
    }

    async applyCoupon(
        orderId: number,
        userId: string,
        code: string,
    ): Promise<Order> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        const userUuid = await this.getUserUuid(userId);
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .where('order.id = :orderId', { orderId })
            .andWhere('user.uuid = :userUuid', { userUuid })
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }
        if (order.status !== OrderStatus.PENDING) {
            apiBadRequest('errors.order.couponOnlyPending');
        }

        const coupon = await this.couponService.findByCode(code);
        if (!coupon) {
            apiBadRequest('errors.coupon.notExists');
        }

        let subtotal = 0;
        for (const item of order.orderItems || []) {
            subtotal += Number(item.subtotal);
        }
        if (subtotal <= 0) {
            apiBadRequest('errors.order.emptyCartCoupon');
        }

        try {
            this.couponService.assertCouponBasics(coupon);
            this.couponService.assertSubtotalMeetsMinimum(coupon, subtotal);
        } catch (e) {
            const msg = (e as Error).message;
            if (msg === 'COUPON_MIN_ORDER') {
                apiBadRequest('errors.coupon.minOrderNotMet', {
                    amount: `${Number(coupon.minOrderAmount).toLocaleString('vi-VN')}`,
                });
            }
            if (msg === 'COUPON_EXPIRED') {
                apiBadRequest('errors.coupon.expiredOrNotActive');
            }
            if (msg === 'COUPON_LIMIT') {
                apiBadRequest('errors.coupon.usageLimitReached');
            }
            apiBadRequest('errors.coupon.notAvailable');
        }

        if (coupon.usageLimitPerUser != null) {
            if (!this.guestService.isGuestUserId(userId)) {
                const used = await this.countPaidOrdersWithCoupon(
                    userUuid,
                    coupon.id,
                );
                if (used >= coupon.usageLimitPerUser) {
                    apiBadRequest('errors.coupon.userLimitReached');
                }
            }
        }

        await this.orderRepository.update(orderId, { couponId: coupon.id });
        await this.calculateOrderTotals(orderId);
        this.logger.log({
            msg: 'order.couponApplied',
            orderId,
            couponId: coupon.id,
            code,
        });
        return this.findOne(orderId, userId);
    }

    async removeCoupon(orderId: number, userId: string): Promise<Order> {
        await this.findOne(orderId, userId);
        await this.orderRepository.update(orderId, { couponId: null });
        await this.calculateOrderTotals(orderId);
        return this.findOne(orderId, userId);
    }

    async addOrderItem(
        orderId: number,
        userId: string,
        dto: AddOrderItemDto,
    ): Promise<OrderItem> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.orderItems', 'orderItems')
            .where('order.id = :orderId', { orderId })
            .andWhere('user.uuid = :userUuid', { userUuid })
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Kiểm tra order có thể thêm item không
        if (order.status !== OrderStatus.PENDING) {
            apiBadRequest('errors.order.cannotAddNonPending');
        }

        // Lấy thông tin product
        const product = await this.productRepository.findOne({
            where: { id: dto.productId },
            relations: {
                images: true,
            },
        });

        if (!product) {
            apiNotFound('errors.product.notFound');
        }

        let variant: ProductVariant = null;
        let unitPrice = resolveVariantUnitPrice(product, null);
        let stockQuantity = product.stockQuantity;
        let lineSku = product.sku;
        const rawLineImage =
            product.images?.find((img) => img.isPrimary)?.imageUrl ||
            product.images?.[0]?.imageUrl ||
            null;
        let lineImage = rawLineImage
            ? this.supabaseService.toStoragePath(rawLineImage)
            : null;
        let variantTitle: string = null;
        let optionSnapshot: Array<{ option: string; value: string }> = [];

        if (dto.variantId) {
            variant = await this.variantRepository.findOne({
                where: { id: dto.variantId, productId: dto.productId },
                relations: {
                    optionValues: {
                        optionValue: {
                            option: true,
                        },
                    },
                },
            });
            if (!variant) {
                apiNotFound('errors.product.variantNotFound');
            }

            unitPrice = resolveVariantUnitPrice(product, variant);
            stockQuantity = variant.stockQuantity;
            lineSku = variant.sku;
            lineImage = variant.imageUrl
                ? this.supabaseService.toStoragePath(variant.imageUrl)
                : lineImage;
            optionSnapshot = (variant.optionValues ?? []).map((item) => ({
                option: item.optionValue.option.name,
                value: item.optionValue.label,
            }));
            variantTitle = optionSnapshot.map((item) => item.value).join(' - ');
        } else if (product.hasVariants) {
            apiBadRequest('errors.product.requiresVariantSelection');
        }

        // Kiểm tra tồn kho
        if (stockQuantity < dto.quantity) {
            apiBadRequest('errors.product.insufficientStock');
        }

        // Kiểm tra xem product đã có trong order chưa
        const existingItem = await this.orderItemRepository.findOne({
            where: {
                orderId: orderId,
                productId: dto.productId,
                variantId: dto.variantId ?? null,
            },
        });

        if (existingItem) {
            // Cập nhật quantity
            const newQuantity = existingItem.quantity + dto.quantity;
            if (stockQuantity < newQuantity) {
                apiBadRequest('errors.product.insufficientStock');
            }

            const subtotal = unitPrice * newQuantity;

            await this.orderItemRepository.update(existingItem.id, {
                quantity: newQuantity,
                subtotal: subtotal,
            });

            // Tính toán lại tổng tiền
            await this.calculateOrderTotals(orderId);

            return await this.orderItemRepository.findOne({
                where: { id: existingItem.id },
                relations: { product: true, variant: true },
            });
        } else {
            // Tạo item mới
            const subtotal = unitPrice * dto.quantity;

            const orderItem = this.orderItemRepository.create({
                orderId: orderId,
                productId: dto.productId,
                variantId: dto.variantId ?? null,
                productName: product.name,
                productSku: lineSku,
                productImage: lineImage,
                variantTitle,
                optionSnapshot,
                price: unitPrice,
                quantity: dto.quantity,
                subtotal: subtotal,
            });

            const savedItem = await this.orderItemRepository.save(orderItem);

            // Tính toán lại tổng tiền
            await this.calculateOrderTotals(orderId);

            return await this.orderItemRepository.findOne({
                where: { id: savedItem.id },
                relations: { product: true, variant: true },
            });
        }
    }

    async updateOrderItem(
        orderId: number,
        itemId: number,
        userId: string,
        dto: UpdateOrderItemDto,
    ): Promise<OrderItem> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .where('order.id = :orderId', { orderId })
            .andWhere('user.uuid = :userUuid', { userUuid })
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Kiểm tra order có thể cập nhật item không
        if (order.status !== OrderStatus.PENDING) {
            apiBadRequest('errors.order.cannotUpdateNonPending');
        }

        const orderItem = await this.orderItemRepository.findOne({
            where: { id: itemId, orderId: orderId },
            relations: { product: true, variant: true },
        });

        if (!orderItem) {
            apiNotFound('errors.order.itemNotFound');
        }

        // Cập nhật quantity nếu có
        if (dto.quantity !== undefined) {
            if (dto.quantity <= 0) {
                apiBadRequest('errors.order.quantityMustBePositive');
            }

            const stockQuantity =
                orderItem.variant?.stockQuantity ??
                orderItem.product.stockQuantity;
            if (stockQuantity < dto.quantity) {
                apiBadRequest('errors.product.insufficientStock');
            }

            const price = Number(orderItem.price);
            const subtotal = price * dto.quantity;

            await this.orderItemRepository.update(itemId, {
                quantity: dto.quantity,
                subtotal: subtotal,
            });

            // Tính toán lại tổng tiền
            await this.calculateOrderTotals(orderId);
        }

        return await this.orderItemRepository.findOne({
            where: { id: itemId },
            relations: { product: true, variant: true },
        });
    }

    async removeOrderItem(
        orderId: number,
        itemId: number,
        userId: string,
    ): Promise<{ success: boolean }> {
        if (this.guestService.isGuestUserId(userId)) {
            await this.guestService.assertGuestOwnsCartOrder(userId, orderId);
        }

        // Lấy uuid từ userId
        const userUuid = await this.getUserUuid(userId);
        const order = await this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .where('order.id = :orderId', { orderId })
            .andWhere('user.uuid = :userUuid', { userUuid })
            .getOne();

        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        // Kiểm tra order có thể xóa item không
        if (order.status !== OrderStatus.PENDING) {
            apiBadRequest('errors.order.cannotRemoveNonPending');
        }

        const orderItem = await this.orderItemRepository.findOne({
            where: { id: itemId, orderId: orderId },
        });

        if (!orderItem) {
            apiNotFound('errors.order.itemNotFound');
        }

        await this.orderItemRepository.remove(orderItem);

        // Tính toán lại tổng tiền
        await this.calculateOrderTotals(orderId);

        return { success: true };
    }

    /**
     * Gắn đơn hàng guest (user_id = pool) sang tài khoản vừa đăng nhập.
     * Cần kèm cookie guest hợp lệ để chứng minh quyền sở hữu giỏ.
     */
    async claimGuestOrderForLoggedInUser(
        authenticatedUserId: string,
        guestSessionToken: string | undefined,
        orderId: number,
    ): Promise<Order> {
        if (this.guestService.isGuestUserId(authenticatedUserId)) {
            apiBadRequest('errors.order.guestCannotClaim');
        }

        if (!guestSessionToken?.trim()) {
            apiBadRequest('errors.order.guestSessionMissing');
        }

        const guestCtx = await this.guestService.getGuestSessionByToken(
            guestSessionToken.trim(),
        );
        if (!guestCtx) {
            apiBadRequest('errors.order.guestSessionInvalid');
        }

        await this.guestService.assertGuestOwnsCartOrder(
            guestCtx.user.id,
            orderId,
        );

        const poolUuid = await this.guestService.getPoolUserUuid();
        const newUuid = await this.getUserUuid(authenticatedUserId);

        const order = await this.orderRepository.findOne({
            where: { id: orderId },
        });
        if (!order) {
            apiNotFound('errors.order.notFound');
        }

        if (order.userId === newUuid) {
            await this.guestService.clearGuestCartMapping(guestCtx.guestId);
            return this.findOne(orderId, authenticatedUserId);
        }

        if (order.userId !== poolUuid) {
            apiBadRequest('errors.order.guestOrderMismatch');
        }

        await this.orderRepository.update(orderId, { userId: newUuid });
        await this.guestService.clearGuestCartMapping(guestCtx.guestId);
        this.logger.log({
            msg: 'order.guestClaimed',
            orderId,
            userId: authenticatedUserId,
        });

        return this.findOne(orderId, authenticatedUserId);
    }
}
