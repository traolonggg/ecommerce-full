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
import { Category } from './category.entity';
import { Locale } from '../../product/entities/locale.entity';

@Entity('category_translations')
@Unique(['categoryId', 'localeId'])
export class CategoryTranslation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'category_id' })
    categoryId: number;

    @Column({ name: 'locale_id' })
    localeId: number;

    @Column()
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @ManyToOne(() => Category, (category) => category.translations, {
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'category_id' })
    category: Category;

    @ManyToOne(() => Locale, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'locale_id' })
    locale: Locale;
}
