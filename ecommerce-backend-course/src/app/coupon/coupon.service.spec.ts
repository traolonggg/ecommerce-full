import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CouponService } from './coupon.service';
import { Coupon } from './entities/coupon.entity';
import { DiscountType } from '../../shared/types/enums';

const mockCouponRepository = (): Partial<Repository<Coupon>> => ({
    count: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
});

const makeCoupon = (overrides: Partial<Coupon> = {}): Coupon =>
    ({
        id: 1,
        code: 'TEST10',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 10,
        maxDiscountAmount: null,
        minOrderAmount: 0,
        usageLimit: null,
        usedCount: 0,
        isActive: true,
        deletedAt: null,
        validFrom: new Date(Date.now() - 86_400_000),
        validUntil: new Date(Date.now() + 86_400_000),
        ...overrides,
    }) as Coupon;

describe('CouponService', () => {
    let service: CouponService;
    let repo: jest.Mocked<Repository<Coupon>>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CouponService,
                {
                    provide: getRepositoryToken(Coupon),
                    useFactory: mockCouponRepository,
                },
                {
                    provide: ConfigService,
                    useValue: {
                        get: jest.fn((key: string) =>
                            key === 'NODE_ENV' ? 'test' : undefined,
                        ),
                    },
                },
            ],
        }).compile();

        service = module.get<CouponService>(CouponService);
        repo = module.get(getRepositoryToken(Coupon));
    });

    describe('normalizeCode', () => {
        it('trims whitespace and uppercases', () => {
            expect(service.normalizeCode('  hello  ')).toBe('HELLO');
            expect(service.normalizeCode('test10')).toBe('TEST10');
        });
    });

    describe('computeDiscountAmount', () => {
        it('computes percentage discount correctly', () => {
            const coupon = makeCoupon({
                discountType: DiscountType.PERCENTAGE,
                discountValue: 10,
            });
            expect(service.computeDiscountAmount(coupon, 200_000)).toBe(20_000);
        });

        it('computes fixed discount correctly', () => {
            const coupon = makeCoupon({
                discountType: DiscountType.FIXED_AMOUNT,
                discountValue: 50_000,
            });
            expect(service.computeDiscountAmount(coupon, 200_000)).toBe(50_000);
        });

        it('caps discount at maxDiscountAmount', () => {
            const coupon = makeCoupon({
                discountType: DiscountType.PERCENTAGE,
                discountValue: 50,
                maxDiscountAmount: 30_000,
            });
            expect(service.computeDiscountAmount(coupon, 200_000)).toBe(30_000);
        });

        it('caps discount at subtotal (cannot exceed order value)', () => {
            const coupon = makeCoupon({
                discountType: DiscountType.FIXED_AMOUNT,
                discountValue: 500_000,
            });
            expect(service.computeDiscountAmount(coupon, 100_000)).toBe(
                100_000,
            );
        });

        it('returns 0 when subtotal is 0', () => {
            const coupon = makeCoupon({
                discountType: DiscountType.PERCENTAGE,
                discountValue: 10,
            });
            expect(service.computeDiscountAmount(coupon, 0)).toBe(0);
        });
    });

    describe('assertCouponBasics', () => {
        it('throws when coupon is inactive', () => {
            const coupon = makeCoupon({ isActive: false });
            expect(() => service.assertCouponBasics(coupon)).toThrow(
                'COUPON_INACTIVE',
            );
        });

        it('throws when coupon is soft-deleted', () => {
            const coupon = makeCoupon({ deletedAt: new Date() });
            expect(() => service.assertCouponBasics(coupon)).toThrow(
                'COUPON_INACTIVE',
            );
        });

        it('throws when coupon has not started yet', () => {
            const coupon = makeCoupon({
                validFrom: new Date(Date.now() + 86_400_000),
            });
            expect(() => service.assertCouponBasics(coupon)).toThrow(
                'COUPON_EXPIRED',
            );
        });

        it('throws when coupon is expired', () => {
            const coupon = makeCoupon({
                validUntil: new Date(Date.now() - 86_400_000),
            });
            expect(() => service.assertCouponBasics(coupon)).toThrow(
                'COUPON_EXPIRED',
            );
        });

        it('throws when usage limit reached', () => {
            const coupon = makeCoupon({ usageLimit: 10, usedCount: 10 });
            expect(() => service.assertCouponBasics(coupon)).toThrow(
                'COUPON_LIMIT',
            );
        });

        it('passes for a valid coupon', () => {
            const coupon = makeCoupon();
            expect(() => service.assertCouponBasics(coupon)).not.toThrow();
        });
    });

    describe('assertSubtotalMeetsMinimum', () => {
        it('throws when subtotal is below minimum', () => {
            const coupon = makeCoupon({ minOrderAmount: 100_000 });
            expect(() =>
                service.assertSubtotalMeetsMinimum(coupon, 50_000),
            ).toThrow('COUPON_MIN_ORDER');
        });

        it('passes when subtotal meets minimum exactly', () => {
            const coupon = makeCoupon({ minOrderAmount: 100_000 });
            expect(() =>
                service.assertSubtotalMeetsMinimum(coupon, 100_000),
            ).not.toThrow();
        });
    });

    describe('findByCode', () => {
        it('normalizes code before querying', async () => {
            (repo.findOne as jest.Mock).mockResolvedValue(null);
            await service.findByCode('  test10  ');
            expect(repo.findOne).toHaveBeenCalledWith({
                where: { code: 'TEST10' },
            });
        });
    });

    describe('seedMockCouponsIfEmpty', () => {
        it('skips seeding when coupons already exist', async () => {
            (repo.count as jest.Mock).mockResolvedValue(5);
            await service.seedMockCouponsIfEmpty();
            expect(repo.save).not.toHaveBeenCalled();
        });

        it('seeds when no coupons exist', async () => {
            (repo.count as jest.Mock).mockResolvedValue(0);
            (repo.create as jest.Mock).mockImplementation((dto) => dto);
            (repo.save as jest.Mock).mockResolvedValue([]);
            await service.seedMockCouponsIfEmpty();
            expect(repo.save).toHaveBeenCalled();
        });
    });
});
