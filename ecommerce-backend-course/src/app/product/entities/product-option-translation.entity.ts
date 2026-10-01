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
import { ProductOption } from './product-option.entity';
import { Locale } from './locale.entity';

@Entity('product_option_translations')
@Unique(['optionId', 'localeId'])
export class ProductOptionTranslation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'option_id' })
    optionId: number;

    @Column({ name: 'locale_id' })
    localeId: number;

    @Column()
    name: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => ProductOption, (option) => option.translations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'option_id' })
    option: ProductOption;

    @ManyToOne(() => Locale, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'locale_id' })
    locale: Locale;
}
