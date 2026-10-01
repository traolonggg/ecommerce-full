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

@Entity('account')
export class Account {
    @PrimaryColumn({ type: 'text' })
    id: string;

    @Column({ name: 'accountId', type: 'text' })
    accountId: string;

    @Column({ name: 'providerId', type: 'text' })
    providerId: string;

    @Column({ name: 'userId', type: 'text', nullable: true })
    userId: string;

    @Column({ name: 'accessToken', type: 'text', nullable: true })
    accessToken: string;

    @Column({ name: 'refreshToken', type: 'text', nullable: true })
    refreshToken: string;

    @Column({ name: 'idToken', type: 'text', nullable: true })
    idToken: string;

    @Column({ name: 'accessTokenExpiresAt', type: 'timestamp', nullable: true })
    accessTokenExpiresAt: Date;

    @Column({
        name: 'refreshTokenExpiresAt',
        type: 'timestamp',
        nullable: true,
    })
    refreshTokenExpiresAt: Date;

    @Column({ type: 'text', nullable: true })
    scope: string;

    @Column({ type: 'text', nullable: true })
    password: string;

    @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp' })
    updatedAt: Date;

    // Relations
    @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
    @JoinColumn({ name: 'userId', referencedColumnName: 'id' })
    user: User;
}
