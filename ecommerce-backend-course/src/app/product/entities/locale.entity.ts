import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity('locales')
export class Locale {
    @PrimaryGeneratedColumn()
    id: number;

    /** Mã BCP-47 rút gọn: vi, en, ja, ko, … */
    @Column({ length: 10, unique: true })
    code: string;

    @Column({ length: 100 })
    name: string;

    @Column({ name: 'native_name', length: 100, nullable: true })
    nativeName: string | null;

    /** Ngôn ngữ gốc — nội dung lưu trên bảng chính (categories, products, …) */
    @Column({ name: 'is_default', default: false })
    isDefault: boolean;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ name: 'display_order', default: 0 })
    displayOrder: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
