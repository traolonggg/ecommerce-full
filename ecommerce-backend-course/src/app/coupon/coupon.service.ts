import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    apiBadRequest,
    apiConflict,
    apiNotFound,
} from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coupon } from '../coupon/entities/coupon.entity';
import { DiscountType } from '../../shared/types/enums';
import { buildMockCouponRows } from './coupon-mock.data';
import { ValidateCouponDto } from './dto/validate-coupon.dto';
import { CouponPageQueryDto } from './dto/coupon-page-query.dto';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';

@Injectable()
export class CouponService implements OnModuleInit {
    constructor(
        @InjectRepository(Coupon)
        private readonly couponRepository: Repository<Coupon>,
        private readonly configService: ConfigService,
    ) {}

    async onModuleInit(): Promise<void> {
        if (this.configService.get<string>('NODE_ENV') === 'production') {
            return;
        }
        await this.seedMockCouponsIfEmpty();
    }

    normalizeCode(code: string): string {
        return code.trim().toUpperCase();
    }

    async seedMockCouponsIfEmpty(): Promise<void> {
        const count = await this.couponRepository.count();
        if (count > 0) {
            return;
        }
        const rows = buildMockCouponRows();
        await this.couponRepository.save(
            rows.map((r) => this.couponRepository.create(r)),
        );
    }

    async findByCode(code: string): Promise<Coupon | null> {
        const normalized = this.normalizeCode(code);
        return this.couponRepository.findOne({
            where: { code: normalized },
        });
    }

    async findLatestActive(limit = 8): Promise<Coupon[]> {
        const take = Math.max(1, Math.min(limit, 50));
        const now = new Date();
        return this.couponRepository
            .createQueryBuilder('c')
            .where('c.is_active = :active', { active: true })
            .andWhere('c.deleted_at IS NULL')
            .andWhere('c.valid_from <= :now', { now })
            .andWhere('c.valid_until >= :now', { now })
            .orderBy('c.created_at', 'DESC')
            .take(take)
            .getMany();
    }

    computeDiscountAmount(coupon: Coupon, subtotal: number): number {
        if (subtotal <= 0) {
            return 0;
        }
        let discount = 0;
        if (coupon.discountType === DiscountType.PERCENTAGE) {
            discount = (subtotal * Number(coupon.discountValue)) / 100;
        } else {
            discount = Number(coupon.discountValue);
        }
        if (
            coupon.maxDiscountAmount != null &&
            Number(coupon.maxDiscountAmount) > 0
        ) {
            discount = Math.min(discount, Number(coupon.maxDiscountAmount));
        }
        discount = Math.min(discount, subtotal);
        return Math.round(discount * 100) / 100;
    }

    assertCouponBasics(coupon: Coupon, now = new Date()): void {
        if (!coupon.isActive) {
            throw new Error('COUPON_INACTIVE');
        }
        if (coupon.deletedAt) {
            throw new Error('COUPON_INACTIVE');
        }
        const t = now.getTime();
        if (
            new Date(coupon.validFrom).getTime() > t ||
            new Date(coupon.validUntil).getTime() < t
        ) {
            throw new Error('COUPON_EXPIRED');
        }
        if (
            coupon.usageLimit != null &&
            coupon.usedCount >= coupon.usageLimit
        ) {
            throw new Error('COUPON_LIMIT');
        }
    }

    assertSubtotalMeetsMinimum(coupon: Coupon, subtotal: number): void {
        if (subtotal < Number(coupon.minOrderAmount || 0)) {
            throw new Error('COUPON_MIN_ORDER');
        }
    }

    async validatePreview(dto: ValidateCouponDto): Promise<{
        valid: boolean;
        message?: string;
        discountAmount?: number;
        coupon?: {
            id: number;
            code: string;
            description: string | null;
            discountType: DiscountType;
            discountValue: number;
            minOrderAmount: number;
        };
    }> {
        const coupon = await this.findByCode(dto.code);
        if (!coupon) {
            return { valid: false, message: 'Mã không tồn tại' };
        }
        try {
            this.assertCouponBasics(coupon);
        } catch (e) {
            const code = (e as Error).message;
            if (code === 'COUPON_EXPIRED') {
                return {
                    valid: false,
                    message: 'Mã đã hết hạn hoặc chưa có hiệu lực',
                };
            }
            if (code === 'COUPON_LIMIT') {
                return { valid: false, message: 'Mã đã hết lượt sử dụng' };
            }
            return { valid: false, message: 'Mã không khả dụng' };
        }
        const subtotal = dto.subtotal != null ? Number(dto.subtotal) : 0;
        if (subtotal > 0) {
            try {
                this.assertSubtotalMeetsMinimum(coupon, subtotal);
            } catch {
                return {
                    valid: false,
                    message: `Đơn chưa đạt giá trị tối thiểu ${Number(coupon.minOrderAmount).toLocaleString('vi-VN')}đ`,
                };
            }
        }
        const discountAmount =
            subtotal > 0 ? this.computeDiscountAmount(coupon, subtotal) : 0;
        return {
            valid: true,
            discountAmount,
            coupon: {
                id: coupon.id,
                code: coupon.code,
                description: coupon.description,
                discountType: coupon.discountType,
                discountValue: Number(coupon.discountValue),
                minOrderAmount: Number(coupon.minOrderAmount),
            },
        };
    }

    toAdminRow(c: Coupon) {
        return {
            id: c.id,
            code: c.code,
            description: c.description,
            discountType: c.discountType,
            discountValue: Number(c.discountValue),
            minOrderAmount: Number(c.minOrderAmount ?? 0),
            maxDiscountAmount:
                c.maxDiscountAmount != null
                    ? Number(c.maxDiscountAmount)
                    : null,
            usageLimit: c.usageLimit,
            usageLimitPerUser: c.usageLimitPerUser,
            usedCount: c.usedCount,
            validFrom: c.validFrom,
            validUntil: c.validUntil,
            isActive: c.isActive,
            createdAt: c.createdAt,
            updatedAt: c.updatedAt,
        };
    }

    private assertDiscountRules(
        discountType: DiscountType,
        discountValue: number,
    ): void {
        if (discountType === DiscountType.PERCENTAGE) {
            if (discountValue > 100) {
                apiBadRequest('errors.coupon.percentMax100');
            }
        }
    }

    private assertDateRange(validFrom: Date, validUntil: Date): void {
        if (validUntil.getTime() <= validFrom.getTime()) {
            apiBadRequest('errors.coupon.validUntilBeforeFrom');
        }
    }

    async findPage(query: CouponPageQueryDto) {
        const page = Math.max(1, Number(query.pageNumber ?? 1) || 1);
        const take = Math.max(
            1,
            Math.min(Number(query.pageSize ?? 10) || 10, 100),
        );
        const skip = (page - 1) * take;

        const qb = this.couponRepository
            .createQueryBuilder('c')
            .where('c.deletedAt IS NULL');

        if (query.code?.trim()) {
            qb.andWhere('LOWER(c.code) LIKE :code', {
                code: `%${query.code.trim().toLowerCase()}%`,
            });
        }
        if (query.isActive !== undefined) {
            qb.andWhere('c.isActive = :isActive', {
                isActive: query.isActive,
            });
        }

        const [rows, totalItems] = await qb
            .orderBy('c.createdAt', 'DESC')
            .skip(skip)
            .take(take)
            .getManyAndCount();

        return {
            items: rows.map((c) => this.toAdminRow(c)),
            page,
            pageSize: take,
            totalItems,
            totalPages: Math.ceil(totalItems / take) || 0,
        };
    }

    async findOneAdmin(id: number) {
        const c = await this.couponRepository.findOne({
            where: { id },
        });
        if (!c) {
            apiNotFound('errors.coupon.notFound');
        }
        return this.toAdminRow(c);
    }

    async create(dto: CreateCouponDto) {
        const code = this.normalizeCode(dto.code);
        const exists = await this.couponRepository.findOne({
            where: { code },
            withDeleted: true,
        });
        if (exists) {
            apiConflict('errors.coupon.codeExists');
        }
        const discountType = dto.discountType;
        const discountValue = Number(dto.discountValue);
        this.assertDiscountRules(discountType, discountValue);
        const validFrom = new Date(dto.validFrom);
        const validUntil = new Date(dto.validUntil);
        this.assertDateRange(validFrom, validUntil);

        const entity = this.couponRepository.create({
            code,
            description: dto.description ?? null,
            discountType,
            discountValue,
            minOrderAmount: dto.minOrderAmount ?? 0,
            maxDiscountAmount:
                dto.maxDiscountAmount === undefined
                    ? null
                    : dto.maxDiscountAmount,
            usageLimit: dto.usageLimit === undefined ? null : dto.usageLimit,
            usageLimitPerUser:
                dto.usageLimitPerUser === undefined
                    ? null
                    : dto.usageLimitPerUser,
            usedCount: 0,
            validFrom,
            validUntil,
            isActive: dto.isActive ?? true,
        });
        const saved = await this.couponRepository.save(entity);
        return this.toAdminRow(saved);
    }

    async update(id: number, dto: UpdateCouponDto) {
        const existing = await this.couponRepository.findOne({ where: { id } });
        if (!existing) {
            apiNotFound('errors.coupon.notFound');
        }

        let code = existing.code;
        if (dto.code !== undefined) {
            code = this.normalizeCode(dto.code);
            const dup = await this.couponRepository.findOne({
                where: { code },
                withDeleted: true,
            });
            if (dup && dup.id !== id) {
                apiConflict('errors.coupon.codeExists');
            }
        }

        const discountType = dto.discountType ?? existing.discountType;
        const discountValue =
            dto.discountValue !== undefined
                ? Number(dto.discountValue)
                : Number(existing.discountValue);
        this.assertDiscountRules(discountType, discountValue);

        const validFrom =
            dto.validFrom !== undefined
                ? new Date(dto.validFrom)
                : existing.validFrom;
        const validUntil =
            dto.validUntil !== undefined
                ? new Date(dto.validUntil)
                : existing.validUntil;
        this.assertDateRange(validFrom, validUntil);

        await this.couponRepository.update(id, {
            ...(dto.code !== undefined ? { code } : {}),
            ...(dto.description !== undefined
                ? { description: dto.description }
                : {}),
            ...(dto.discountType !== undefined
                ? { discountType: dto.discountType }
                : {}),
            ...(dto.discountValue !== undefined
                ? { discountValue: dto.discountValue }
                : {}),
            ...(dto.minOrderAmount !== undefined
                ? { minOrderAmount: dto.minOrderAmount }
                : {}),
            ...(dto.maxDiscountAmount !== undefined
                ? { maxDiscountAmount: dto.maxDiscountAmount }
                : {}),
            ...(dto.usageLimit !== undefined
                ? { usageLimit: dto.usageLimit }
                : {}),
            ...(dto.usageLimitPerUser !== undefined
                ? { usageLimitPerUser: dto.usageLimitPerUser }
                : {}),
            ...(dto.validFrom !== undefined ? { validFrom } : {}),
            ...(dto.validUntil !== undefined ? { validUntil } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        });

        return this.findOneAdmin(id);
    }

    async remove(id: number) {
        const exists = await this.couponRepository.findOne({ where: { id } });
        if (!exists) {
            apiNotFound('errors.coupon.notFound');
        }
        await this.couponRepository.softDelete(id);
        return { success: true };
    }
}
