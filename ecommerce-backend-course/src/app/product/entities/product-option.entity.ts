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
import { ProductOptionValue } from './product-option-value.entity';
import { ProductOptionTranslation } from './product-option-translation.entity';

@Entity('product_options')
export class ProductOption {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column()
    name: string;

    @Column({ name: 'display_order', default: 0 })
    displayOrder: number;

    @Column({ default: 'text' })
    type: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => Product, (product) => product.options, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @OneToMany(() => ProductOptionValue, (optionValue) => optionValue.option)
    values: ProductOptionValue[];

    @OneToMany(() => ProductOptionTranslation, (t) => t.option)
    translations: ProductOptionTranslation[];
}
