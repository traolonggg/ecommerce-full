import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Unique,
} from 'typeorm';
import { ProductOptionValue } from './product-option-value.entity';
import { Locale } from './locale.entity';

@Entity('product_option_value_translations')
@Unique(['optionValueId', 'localeId'])
export class ProductOptionValueTranslation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'option_value_id' })
    optionValueId: number;

    @Column({ name: 'locale_id' })
    localeId: number;

    @Column()
    label: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => ProductOptionValue, (value) => value.translations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'option_value_id' })
    optionValue: ProductOptionValue;

    @ManyToOne(() => Locale, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'locale_id' })
    locale: Locale;
}
