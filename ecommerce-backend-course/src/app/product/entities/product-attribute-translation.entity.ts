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
import { ProductAttribute } from './product-attribute.entity';
import { Locale } from './locale.entity';

@Entity('product_attribute_translations')
@Unique(['attributeId', 'localeId'])
export class ProductAttributeTranslation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'attribute_id' })
    attributeId: number;

    @Column({ name: 'locale_id' })
    localeId: number;

    @Column({ name: 'attr_key' })
    key: string;

    @Column({ name: 'attr_value', type: 'text' })
    value: string;

    @Column({ name: 'attr_group', nullable: true })
    group: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => ProductAttribute, (attr) => attr.translations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'attribute_id' })
    attribute: ProductAttribute;

    @ManyToOne(() => Locale, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'locale_id' })
    locale: Locale;
}
