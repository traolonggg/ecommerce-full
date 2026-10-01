import {
    Entity,
    PrimaryColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity('verification')
export class Verification {
    @PrimaryColumn({ type: 'text' })
    id: string;

    @Column({ type: 'text' })
    identifier: string;

    @Column({ type: 'text' })
    value: string;

    @Column({ name: 'expiresAt', type: 'timestamp' })
    expiresAt: Date;

    @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp' })
    updatedAt: Date;
}
