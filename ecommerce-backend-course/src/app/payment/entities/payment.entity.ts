import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToOne,
    JoinColumn,
} from 'typeorm';
import { Order } from '../../order/entities/order.entity';
import { decimalColumn } from '../../../shared/utils/decimal-column.transformer';

export enum PaymentMethod {
    COD = 'cod',
    BANK_TRANSFER = 'bank_transfer',
    VNPAY = 'vnpay',
    MOMO = 'momo',
    ZALOPAY = 'zalopay',
}

export enum PaymentStatusEnum {
    PENDING = 'pending',
    PROCESSING = 'processing',
    COMPLETED = 'completed',
    FAILED = 'failed',
    REFUNDED = 'refunded',
}

@Entity('payments')
export class Payment {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'order_id' })
    orderId: number;

    @Column({ name: 'transaction_id', unique: true, nullable: true })
    transactionId: string;

    @Column({ name: 'payos_order_code', type: 'bigint', nullable: true })
    payosOrderCode: number;

    @Column({
        name: 'payment_method',
        type: 'enum',
        enum: PaymentMethod,
        enumName: 'payment_method_enum',
    })
    paymentMethod: PaymentMethod;

    @Column(decimalColumn)
    amount: number;

    @Column({
        type: 'enum',
        enum: PaymentStatusEnum,
        default: PaymentStatusEnum.PENDING,
        enumName: 'payment_status_detail_enum',
    })
    status: PaymentStatusEnum;

    @Column({ name: 'payment_details', type: 'text', nullable: true })
    paymentDetails: string;

    @Column({ name: 'gateway_response', type: 'text', nullable: true })
    gatewayResponse: string;

    @Column({ name: 'payment_link_url', type: 'text', nullable: true })
    paymentLinkUrl: string;

    @Column({ name: 'qr_code', type: 'text', nullable: true })
    qrCode: string;

    @Column({ name: 'bank_bin', nullable: true })
    bankBin: string;

    @Column({ name: 'bank_account_number', nullable: true })
    bankAccountNumber: string;

    @Column({ name: 'bank_account_name', nullable: true })
    bankAccountName: string;

    @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
    paidAt: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @OneToOne(() => Order, (order) => order.payment)
    @JoinColumn({ name: 'order_id' })
    order: Order;
}
