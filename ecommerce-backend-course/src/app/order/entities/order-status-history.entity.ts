import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { OrderStatus } from '../../../shared/types/enums';
import { User } from '../../user/entities/user.entity';

@Entity('order_status_history')
export class OrderStatusHistory {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'order_id' })
    orderId: number;

    @Column({ name: 'user_id', nullable: true })
    userId: string;

    @Column({
        type: 'enum',
        enum: OrderStatus,
        enumName: 'order_status_enum',
    })
    status: OrderStatus;

    @Column({ type: 'text', nullable: true })
    note: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @ManyToOne(() => Order, (order) => order.statusHistory, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'order_id' })
    order: Order;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;
}
