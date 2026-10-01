import {
    Entity,
    PrimaryColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity('session')
export class Session {
    @PrimaryColumn({ type: 'text' })
    id: string;

    @Column({ name: 'expiresAt', type: 'timestamp' })
    expiresAt: Date;

    @Column({ type: 'text', unique: true })
    token: string;

    @Column({ name: 'ipAddress', type: 'text', nullable: true })
    ipAddress: string;

    @Column({ name: 'userAgent', type: 'text', nullable: true })
    userAgent: string;

    @Column({ name: 'userId', type: 'text', nullable: true })
    userId: string;

    @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp' })
    updatedAt: Date;

    // Relations
    @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
    @JoinColumn({ name: 'userId', referencedColumnName: 'id' })
    user: User;
}
