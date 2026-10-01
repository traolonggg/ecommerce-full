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
import { Product } from './product.entity';
import { Locale } from './locale.entity';

@Entity('product_translations')
@Unique(['productId', 'localeId'])
export class ProductTranslation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'product_id' })
    productId: number;

    @Column({ name: 'locale_id' })
    localeId: number;

    @Column()
    name: string;

    @Column({ name: 'short_description', type: 'text', nullable: true })
    shortDescription: string | null;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => Product, (product) => product.translations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @ManyToOne(() => Locale, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'locale_id' })
    locale: Locale;
}
