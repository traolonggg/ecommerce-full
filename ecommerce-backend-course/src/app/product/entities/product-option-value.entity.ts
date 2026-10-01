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
import { ProductOption } from './product-option.entity';
import { VariantOptionValue } from './variant-option-value.entity';
import { ProductOptionValueTranslation } from './product-option-value-translation.entity';
import { nullableDecimalColumn } from '../../../shared/utils/decimal-column.transformer';

@Entity('product_option_values')
export class ProductOptionValue {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'option_id' })
    optionId: number;

    @Column()
    value: string;

    @Column()
    label: string;

    @Column({
        name: 'price_modifier',
        ...nullableDecimalColumn,
    })
    priceModifier: number;

    @Column({ name: 'display_order', default: 0 })
    displayOrder: number;

    @Column({ type: 'jsonb', nullable: true })
    metadata: Record<string, unknown>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => ProductOption, (option) => option.values, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'option_id' })
    option: ProductOption;

    @OneToMany(
        () => VariantOptionValue,
        (variantOptionValue) => variantOptionValue.optionValue,
    )
    variantOptionValues: VariantOptionValue[];

    @OneToMany(() => ProductOptionValueTranslation, (t) => t.optionValue)
    translations: ProductOptionValueTranslation[];
}
