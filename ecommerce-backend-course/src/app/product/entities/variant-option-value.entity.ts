import { Entity, ManyToOne, JoinColumn, PrimaryColumn } from 'typeorm';
import { ProductVariant } from './product-variant.entity';
import { ProductOptionValue } from './product-option-value.entity';

@Entity('variant_option_values')
export class VariantOptionValue {
    @PrimaryColumn({ name: 'variant_id' })
    variantId: number;

    @PrimaryColumn({ name: 'option_value_id' })
    optionValueId: number;

    @ManyToOne(() => ProductVariant, (variant) => variant.optionValues, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'variant_id' })
    variant: ProductVariant;

    @ManyToOne(
        () => ProductOptionValue,
        (optionValue) => optionValue.variantOptionValues,
        {
            onDelete: 'CASCADE',
        },
    )
    @JoinColumn({ name: 'option_value_id' })
    optionValue: ProductOptionValue;
}
