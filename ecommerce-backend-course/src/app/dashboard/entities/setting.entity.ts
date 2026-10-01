import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    UpdateDateColumn,
} from 'typeorm';
import { SettingType } from '../../../shared/types/enums';

@Entity('settings')
export class Setting {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    key: string;

    @Column({ type: 'text' })
    value: string;

    @Column({ nullable: true })
    description: string;

    @Column({
        type: 'enum',
        enum: SettingType,
        default: SettingType.STRING,
        enumName: 'setting_type_enum',
    })
    type: SettingType;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
