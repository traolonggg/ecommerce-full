import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { Product } from '../../product/entities/product.entity';
import { ProductVariant } from '../../product/entities/product-variant.entity';
import { decimalColumn } from '../../../shared/utils/decimal-column.transformer';

@Entity('order_items')
export class OrderItem {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'order_id' })
    orderId: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column({ name: 'variant_id', nullable: true })
    variantId: number;

    @Column({ name: 'product_name' })
    productName: string;

    @Column({ name: 'product_sku' })
    productSku: string;

    @Column({ name: 'product_image', nullable: true })
    productImage: string;

    @Column({ name: 'variant_title', nullable: true })
    variantTitle: string;

    @Column({ name: 'option_snapshot', type: 'jsonb', nullable: true })
    optionSnapshot: Array<{ option: string; value: string }>;

    @Column(decimalColumn)
    price: number;

    @Column({ type: 'int' })
    quantity: number;

    @Column(decimalColumn)
    subtotal: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @ManyToOne(() => Order, (order) => order.orderItems, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'order_id' })
    order: Order;

    @ManyToOne(() => Product, (product) => product.orderItems)
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @ManyToOne(() => ProductVariant, (variant) => variant.orderItems, {
        nullable: true,
    })
    @JoinColumn({ name: 'variant_id' })
    variant: ProductVariant;
}
