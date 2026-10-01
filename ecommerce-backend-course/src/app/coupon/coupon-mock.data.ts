import { DiscountType } from '../../shared/types/enums';

export type CouponMockSeed = {
    code: string;
    description: string;
    discountType: DiscountType;
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    usageLimit: number | null;
    usageLimitPerUser: number | null;
};

function addYears(d: Date, y: number): Date {
    const x = new Date(d);
    x.setFullYear(x.getFullYear() + y);
    return x;
}

/** Dữ liệu mẫu — chỉ insert khi bảng coupons trống (môi trường dev). */
export function buildMockCouponRows(now = new Date()) {
    const validFrom = new Date(now);
    validFrom.setDate(validFrom.getDate() - 7);
    const validUntil = addYears(now, 1);

    const seeds: CouponMockSeed[] = [
        {
            code: 'WELCOME10',
            description: 'Giảm 10% cho đơn đầu tiên (tối đa 200.000đ)',
            discountType: DiscountType.PERCENTAGE,
            discountValue: 10,
            minOrderAmount: 500000,
            maxDiscountAmount: 200000,
            usageLimit: 1000,
            usageLimitPerUser: 1,
        },
        {
            code: 'TECH50K',
            description: 'Giảm cố định 50.000đ cho đơn từ 1.000.000đ',
            discountType: DiscountType.FIXED_AMOUNT,
            discountValue: 50000,
            minOrderAmount: 1000000,
            maxDiscountAmount: null,
            usageLimit: 500,
            usageLimitPerUser: 3,
        },
        {
            code: 'FLASH20',
            description: 'Flash sale: giảm 20% (tối đa 500.000đ)',
            discountType: DiscountType.PERCENTAGE,
            discountValue: 20,
            minOrderAmount: 2000000,
            maxDiscountAmount: 500000,
            usageLimit: 200,
            usageLimitPerUser: 1,
        },
        {
            code: 'FREESHIP',
            description: 'Ưu đãi 30.000đ khi mua từ 300.000đ',
            discountType: DiscountType.FIXED_AMOUNT,
            discountValue: 30000,
            minOrderAmount: 300000,
            maxDiscountAmount: null,
            usageLimit: null,
            usageLimitPerUser: null,
        },
    ];

    return seeds.map((s) => ({
        ...s,
        validFrom,
        validUntil,
        isActive: true,
        usedCount: 0,
    }));
}
