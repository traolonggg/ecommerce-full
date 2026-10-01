import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { ProductImage } from '../../product-image/entities/product-image.entity';
import { CartItem } from '../../order/entities/cart-item.entity';
import { OrderItem } from '../../order/entities/order-item.entity';
import { VariantOptionValue } from './variant-option-value.entity';
import { nullableDecimalColumn } from '../../../shared/utils/decimal-column.transformer';

@Entity('product_variants')
export class ProductVariant {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column({ unique: true })
    sku: string;

    @Column({ nullable: true })
    barcode: string;

    @Column(nullableDecimalColumn)
    price: number;

    @Column({
        name: 'compare_at_price',
        ...nullableDecimalColumn,
    })
    compareAtPrice: number;

    @Column({ name: 'stock_quantity', default: 0 })
    stockQuantity: number;

    @Column({ name: 'low_stock_threshold', default: 0 })
    lowStockThreshold: number;

    @Column(nullableDecimalColumn)
    weight: number;

    @Column({ nullable: true })
    slug: string;

    @Column({ name: 'image_url', nullable: true })
    imageUrl: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => Product, (product) => product.variants, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @OneToMany(() => ProductImage, (image) => image.variant)
    images: ProductImage[];

    @OneToMany(() => CartItem, (cartItem) => cartItem.variant)
    cartItems: CartItem[];

    @OneToMany(() => OrderItem, (orderItem) => orderItem.variant)
    orderItems: OrderItem[];

    @OneToMany(
        () => VariantOptionValue,
        (variantOptionValue) => variantOptionValue.variant,
    )
    optionValues: VariantOptionValue[];
}
