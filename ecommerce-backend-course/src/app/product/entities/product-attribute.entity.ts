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
import { ProductAttributeTranslation } from './product-attribute-translation.entity';

@Entity('product_attributes')
export class ProductAttribute {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column({ name: 'attr_key', length: 255 })
    key: string;

    @Column({ name: 'attr_value', type: 'text' })
    value: string;

    @Column({ name: 'attr_group', length: 255, nullable: true })
    group: string | null;

    @Column({ name: 'display_order', default: 0 })
    displayOrder: number;

    @Column({ name: 'is_filterable', default: false })
    isFilterable: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => Product, (product) => product.attributes, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @OneToMany(() => ProductAttributeTranslation, (t) => t.attribute)
    translations: ProductAttributeTranslation[];
}
