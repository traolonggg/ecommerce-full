import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
} from 'typeorm';
import { Category } from '../../category/entities/category.entity';
import { ProductImage } from '../../product-image/entities/product-image.entity';
import { CartItem } from '../../order/entities/cart-item.entity';
import { OrderItem } from '../../order/entities/order-item.entity';
import { Review } from './review.entity';
import { ProductVariant } from './product-variant.entity';
import { ProductOption } from './product-option.entity';
import { ProductAttribute } from './product-attribute.entity';
import { ProductTranslation } from './product-translation.entity';
import {
    decimalColumn,
    decimalColumnTransformer,
    nullableDecimalColumn,
} from '../../../shared/utils/decimal-column.transformer';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'category_id' })
    categoryId: number;

    @Column()
    name: string;

    @Column({ unique: true })
    slug: string;

    @Column({ name: 'short_description', type: 'text', nullable: true })
    shortDescription: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column(decimalColumn)
    price: number;

    @Column({
        name: 'compare_at_price',
        ...nullableDecimalColumn,
    })
    compareAtPrice: number;

    @Column({ name: 'stock_quantity', default: 0 })
    stockQuantity: number;

    @Column({ unique: true })
    sku: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ name: 'is_featured', default: false })
    isFeatured: boolean;

    @Column({ name: 'view_count', default: 0 })
    viewCount: number;

    @Column({
        name: 'rating_average',
        type: 'decimal',
        precision: 3,
        scale: 2,
        default: 0,
        transformer: decimalColumnTransformer,
    })
    ratingAverage: number;

    @Column({ name: 'review_count', default: 0 })
    reviewCount: number;

    @Column({ name: 'has_variants', default: false })
    hasVariants: boolean;

    @Column(nullableDecimalColumn)
    weight: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt: Date;

    @ManyToOne(() => Category, (category) => category.products)
    @JoinColumn({ name: 'category_id' })
    category: Category;

    @OneToMany(() => ProductImage, (image) => image.product)
    images: ProductImage[];

    @OneToMany(() => CartItem, (cartItem) => cartItem.product)
    cartItems: CartItem[];

    @OneToMany(() => OrderItem, (orderItem) => orderItem.product)
    orderItems: OrderItem[];

    @OneToMany(() => Review, (review) => review.product)
    reviews: Review[];

    @OneToMany(() => ProductVariant, (variant) => variant.product)
    variants: ProductVariant[];

    @OneToMany(() => ProductOption, (option) => option.product)
    options: ProductOption[];

    @OneToMany(() => ProductAttribute, (attr) => attr.product)
    attributes: ProductAttribute[];

    @OneToMany(() => ProductTranslation, (t) => t.product)
    translations: ProductTranslation[];
}
