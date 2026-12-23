import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Product } from '../../product/entities/product.entity';
import { ProductVariant } from '../../product/entities/product-variant.entity';

@Entity('product_images')
export class ProductImage {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column({ name: 'variant_id', nullable: true })
    variantId: number;

    @Column({ name: 'image_url' })
    imageUrl: string;

    @Column({ name: 'alt_text', nullable: true })
    altText: string;

    @Column({ name: 'display_order', default: 0 })
    displayOrder: number;

    @Column({ name: 'is_primary', default: false })
    isPrimary: boolean;

    @Column({ name: 'idempotency_key', type: 'text', nullable: true })
    idempotencyKey: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @ManyToOne(() => Product, (product) => product.images, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @ManyToOne(() => ProductVariant, (variant) => variant.images, {
        onDelete: 'CASCADE',
        nullable: true,
    })
    @JoinColumn({ name: 'variant_id' })
    variant: ProductVariant;
}
