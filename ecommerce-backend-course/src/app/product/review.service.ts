import {
    Injectable,
    ForbiddenException,
    ConflictException,
    Logger,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Review } from './entities/review.entity';
import { Product } from './entities/product.entity';
import { Order } from '../order/entities/order.entity';
import { User } from '../user/entities/user.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { QueryReviewDto } from './dto/query-review.dto';
import { apiNotFound, apiBadRequest } from '../../shared/helpers/api-i18n';
import { OrderStatus, UserRole } from '../../shared/types/enums';

@Injectable()
export class ReviewService {
    private readonly logger = new Logger(ReviewService.name);

    constructor(
        @InjectRepository(Review)
        private readonly reviewRepository: Repository<Review>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    /**
     * Kiểm tra user đã mua và nhận sản phẩm này chưa
     */
    private async hasPurchasedProduct(
        userUuid: string,
        productId: number,
    ): Promise<boolean> {
        // UC08.1 (BR-06): chỉ cho phép đánh giá khi đơn hàng đã giao thành
        // công (DELIVERED) hoặc đã hoàn tất (COMPLETED, trạng thái sau
        // DELIVERED trong state machine) — không cho đánh giá khi đơn mới
        // PENDING/CONFIRMED/PROCESSING/SHIPPING dù đã thanh toán.
        const count = await this.orderRepository
            .createQueryBuilder('order')
            .innerJoin('order.orderItems', 'item')
            .where('order.userId = :userUuid', { userUuid })
            .andWhere('item.productId = :productId', { productId })
            .andWhere('order.status IN (:...deliveredStatuses)', {
                deliveredStatuses: [
                    OrderStatus.DELIVERED,
                    OrderStatus.COMPLETED,
                ],
            })
            .getCount();
        return count > 0;
    }

    /**
     * Cập nhật rating_average và review_count của product
     */
    private async recalculateProductRating(productId: number): Promise<void> {
        const result = await this.reviewRepository
            .createQueryBuilder('review')
            .select('AVG(review.rating)', 'avg')
            .addSelect('COUNT(*)', 'count')
            .where('review.productId = :productId', { productId })
            .andWhere('review.isApproved = true')
            .andWhere('review.deletedAt IS NULL')
            .getRawOne<{ avg: string; count: string }>();

        const avg = result?.avg ? parseFloat(result.avg) : 0;
        const count = result?.count ? parseInt(result.count, 10) : 0;

        await this.productRepository.update(productId, {
            ratingAverage: Math.round(avg * 100) / 100,
            reviewCount: count,
        });
    }

    async create(
        userId: string,
        productId: number,
        dto: CreateReviewDto,
    ): Promise<Review> {
        // Tìm user
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            apiNotFound('errors.common.userNotFound');
        }

        // Kiểm tra sản phẩm tồn tại
        const product = await this.productRepository.findOne({
            where: { id: productId },
        });
        if (!product) {
            apiNotFound('errors.product.notFound');
        }

        // Kiểm tra user đã mua sản phẩm chưa
        const purchased = await this.hasPurchasedProduct(user.uuid, productId);
        if (!purchased) {
            throw new ForbiddenException(
                'Bạn phải mua sản phẩm này mới có thể đánh giá',
            );
        }

        // Kiểm tra user chưa review sản phẩm này
        const existing = await this.reviewRepository.findOne({
            where: { productId, userId: user.id },
        });
        if (existing) {
            throw new ConflictException(
                'Bạn đã đánh giá sản phẩm này rồi',
            );
        }

        const review = this.reviewRepository.create({
            productId,
            userId: user.id,
            orderId: dto.orderId ?? null,
            rating: dto.rating,
            comment: dto.comment ?? null,
            isVerifiedPurchase: true,
            isApproved: true, // auto-approve, admin có thể review sau
        });

        const saved = await this.reviewRepository.save(review);
        await this.recalculateProductRating(productId);

        this.logger.log({
            msg: 'review.created',
            reviewId: saved.id,
            productId,
            userId,
        });

        return this.reviewRepository.findOne({
            where: { id: saved.id },
            relations: { user: true },
        });
    }

    async findAll(
        productId: number,
        query: QueryReviewDto,
    ): Promise<{
        items: Review[];
        page: number;
        pageSize: number;
        totalItems: number;
        totalPages: number;
        ratingAverage: number;
        ratingDistribution: Record<number, number>;
    }> {
        const page = Math.max(1, query.page ?? 1);
        const limit = Math.min(Math.max(query.limit ?? 10, 1), 50);
        const skip = (page - 1) * limit;

        const qb = this.reviewRepository
            .createQueryBuilder('review')
            .leftJoinAndSelect('review.user', 'user')
            .where('review.productId = :productId', { productId })
            .andWhere('review.isApproved = true')
            .andWhere('review.deletedAt IS NULL');

        if (query.rating) {
            qb.andWhere('review.rating = :rating', { rating: query.rating });
        }

        const totalItems = await qb.clone().getCount();

        const items = await qb
            .orderBy('review.createdAt', 'DESC')
            .offset(skip)
            .limit(limit)
            .getMany();

        // Tính rating distribution
        const distResult = await this.reviewRepository
            .createQueryBuilder('review')
            .select('review.rating', 'rating')
            .addSelect('COUNT(*)', 'count')
            .where('review.productId = :productId', { productId })
            .andWhere('review.isApproved = true')
            .andWhere('review.deletedAt IS NULL')
            .groupBy('review.rating')
            .getRawMany<{ rating: string; count: string }>();

        const ratingDistribution: Record<number, number> = {
            1: 0,
            2: 0,
            3: 0,
            4: 0,
            5: 0,
        };
        let totalRating = 0;
        let totalCount = 0;
        for (const row of distResult) {
            const r = parseInt(row.rating, 10);
            const c = parseInt(row.count, 10);
            ratingDistribution[r] = c;
            totalRating += r * c;
            totalCount += c;
        }
        const ratingAverage =
            totalCount > 0
                ? Math.round((totalRating / totalCount) * 100) / 100
                : 0;

        return {
            items,
            page,
            pageSize: limit,
            totalItems,
            totalPages: Math.ceil(totalItems / limit) || 0,
            ratingAverage,
            ratingDistribution,
        };
    }

    async update(
        userId: string,
        productId: number,
        reviewId: number,
        dto: UpdateReviewDto,
        userRole?: UserRole,
    ): Promise<Review> {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            apiNotFound('errors.common.userNotFound');
        }

        const review = await this.reviewRepository.findOne({
            where: { id: reviewId, productId },
        });
        if (!review) {
            apiNotFound('errors.review.notFound');
        }

        // Chỉ chủ sở hữu hoặc admin mới được sửa
        if (review.userId !== user.id && userRole !== UserRole.ADMIN) {
            throw new ForbiddenException(
                'Bạn không có quyền chỉnh sửa review này',
            );
        }

        await this.reviewRepository.update(reviewId, {
            ...(dto.rating !== undefined && { rating: dto.rating }),
            ...(dto.comment !== undefined && { comment: dto.comment }),
        });

        await this.recalculateProductRating(productId);

        return this.reviewRepository.findOne({
            where: { id: reviewId },
            relations: { user: true },
        });
    }

    async remove(
        userId: string,
        productId: number,
        reviewId: number,
        userRole?: UserRole,
    ): Promise<{ success: boolean }> {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            apiNotFound('errors.common.userNotFound');
        }

        const review = await this.reviewRepository.findOne({
            where: { id: reviewId, productId },
        });
        if (!review) {
            apiNotFound('errors.review.notFound');
        }

        // Chỉ chủ sở hữu hoặc admin mới được xoá
        if (review.userId !== user.id && userRole !== UserRole.ADMIN) {
            throw new ForbiddenException(
                'Bạn không có quyền xoá review này',
            );
        }

        await this.reviewRepository.softDelete(reviewId);
        await this.recalculateProductRating(productId);

        this.logger.log({
            msg: 'review.removed',
            reviewId,
            productId,
            userId,
        });

        return { success: true };
    }
}
