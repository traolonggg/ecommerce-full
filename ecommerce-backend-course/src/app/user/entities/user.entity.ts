import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    OneToMany,
} from 'typeorm';
import { Order } from '../../order/entities/order.entity';
import { CartItem } from '../../order/entities/cart-item.entity';
import { Address } from '../../profile/entities/address.entity';
import { Review } from '../../product/entities/review.entity';
import { Notification } from './notification.entity';
import { Session } from '../../auth/entities/session.entity';
import { Account } from '../../account/entities/account.entity';
import { UserRole } from '../../../shared/types/enums';

@Entity('user')
export class User {
    @PrimaryGeneratedColumn('uuid')
    uuid: string;

    @Column({ name: 'id', type: 'text', unique: true })
    id: string;

    @Column({ name: 'name' })
    name: string;

    @Column({ unique: true })
    email: string;

    @Column({ name: 'emailVerified', default: false })
    emailVerified: boolean;

    @Column({ name: 'emailVerifiedAt', nullable: true })
    emailVerifiedAt: Date;

    @Column({ name: 'image', nullable: true })
    image: string;

    @Column({ nullable: true })
    phone: string;

    @Column({ name: 'birthday', nullable: true })
    birthday: Date;

    @Column({ name: 'gender', nullable: true })
    gender: string;

    @Column({
        type: 'enum',
        enum: UserRole,
        default: UserRole.CUSTOMER,
        enumName: 'user_role_enum',
    })
    role: UserRole;

    @CreateDateColumn({ name: 'createdAt' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updatedAt' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deletedAt' })
    deletedAt: Date;

    // Relations
    @OneToMany(() => Order, (order) => order.user)
    orders: Order[];

    @OneToMany(() => CartItem, (cartItem) => cartItem.user)
    cartItems: CartItem[];

    @OneToMany(() => Address, (address) => address.user)
    addresses: Address[];

    @OneToMany(() => Review, (review) => review.user)
    reviews: Review[];

    @OneToMany(() => Notification, (notification) => notification.user)
    notifications: Notification[];

    @OneToMany(() => Session, (session) => session.user)
    sessions: Session[];

    @OneToMany(() => Account, (account) => account.user)
    accounts: Account[];
}
