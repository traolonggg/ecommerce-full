import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Unique,
} from 'typeorm';
import { Product } from '../../product/entities/product.entity';

@Entity('wishlists')
@Unique(['userId', 'productId'])
export class Wishlist {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'user_id', type: 'text' })
    userId: string;

    @Column({ name: 'product_id', type: 'int' })
    productId: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @ManyToOne(() => Product, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'product_id' })
    product: Product;
}

