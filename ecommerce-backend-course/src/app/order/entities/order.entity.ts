import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    OneToMany,
    OneToOne,
    JoinColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../../payment/entities/payment.entity';
import { OrderStatusHistory } from './order-status-history.entity';
import { Coupon } from '../../coupon/entities/coupon.entity';
import { OrderStatus, PaymentStatus } from '../../../shared/types/enums';
import { decimalColumn } from '../../../shared/utils/decimal-column.transformer';

@Entity('orders')
export class Order {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'user_id', type: 'text' })
    userId: string;

    @Column({ name: 'order_number', unique: true })
    orderNumber: string;

    @Column(decimalColumn)
    subtotal: number;

    @Column({
        name: 'discount_amount',
        ...decimalColumn,
        default: 0,
    })
    discountAmount: number;

    @Column({
        name: 'shipping_fee',
        ...decimalColumn,
        default: 0,
    })
    shippingFee: number;

    @Column({
        name: 'tax_amount',
        ...decimalColumn,
        default: 0,
    })
    taxAmount: number;

    @Column({ name: 'total_amount', ...decimalColumn })
    totalAmount: number;

    @Column({
        type: 'enum',
        enum: OrderStatus,
        default: OrderStatus.PENDING,
        enumName: 'order_status_enum',
    })
    status: OrderStatus;

    @Column({
        name: 'payment_status',
        type: 'enum',
        enum: PaymentStatus,
        default: PaymentStatus.UNPAID,
        enumName: 'payment_status_enum',
    })
    paymentStatus: PaymentStatus;

    @Column({ name: 'customer_name' })
    customerName: string;

    @Column({ name: 'customer_email' })
    customerEmail: string;

    @Column({ name: 'customer_phone' })
    customerPhone: string;

    @Column({ name: 'shipping_address', type: 'text' })
    shippingAddress: string;

    @Column({ name: 'billing_address', type: 'text', nullable: true })
    billingAddress: string;

    @Column({ name: 'customer_note', type: 'text', nullable: true })
    customerNote: string;

    @Column({ name: 'admin_note', type: 'text', nullable: true })
    adminNote: string;

    @Column({ name: 'coupon_id', nullable: true })
    couponId: number;

    @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
    confirmedAt: Date;

    @Column({ name: 'shipped_at', type: 'timestamp', nullable: true })
    shippedAt: Date;

    @Column({ name: 'delivered_at', type: 'timestamp', nullable: true })
    deliveredAt: Date;

    @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
    cancelledAt: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt: Date;

    @ManyToOne(() => User, (user) => user.orders)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @OneToMany(() => OrderItem, (orderItem) => orderItem.order)
    orderItems: OrderItem[];

    @OneToOne(() => Payment, (payment) => payment.order)
    payment: Payment;

    @OneToMany(() => OrderStatusHistory, (history) => history.order)
    statusHistory: OrderStatusHistory[];

    @ManyToOne(() => Coupon)
    @JoinColumn({ name: 'coupon_id' })
    coupon: Coupon;
}
