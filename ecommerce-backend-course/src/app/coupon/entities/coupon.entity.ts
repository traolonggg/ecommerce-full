import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
} from 'typeorm';
import { DiscountType } from '../../../shared/types/enums';

@Entity('coupons')
export class Coupon {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    code: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({
        name: 'discount_type',
        type: 'enum',
        enum: DiscountType,
        enumName: 'discount_type_enum',
    })
    discountType: DiscountType;

    @Column({
        name: 'discount_value',
        type: 'decimal',
        precision: 18,
        scale: 2,
    })
    discountValue: number;

    @Column({
        name: 'min_order_amount',
        type: 'decimal',
        precision: 18,
        scale: 2,
        default: 0,
    })
    minOrderAmount: number;

    @Column({
        name: 'max_discount_amount',
        type: 'decimal',
        precision: 18,
        scale: 2,
        nullable: true,
    })
    maxDiscountAmount: number;

    @Column({ name: 'usage_limit', nullable: true })
    usageLimit: number;

    @Column({ name: 'usage_limit_per_user', nullable: true })
    usageLimitPerUser: number;

    @Column({ name: 'used_count', default: 0 })
    usedCount: number;

    @Column({ name: 'valid_from', type: 'timestamp' })
    validFrom: Date;

    @Column({ name: 'valid_until', type: 'timestamp' })
    validUntil: Date;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt: Date;
}
