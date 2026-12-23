import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { Repository, Like } from 'typeorm';
import { UserRole } from '../../shared/types/enums';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';

@Injectable()
export class UserService {
    private readonly logger = new Logger(UserService.name);

    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly sessionService: SessionService,
        private readonly tokenBlacklistService: TokenBlacklistService,
    ) {}

    /**
     * Revoke every active session of a user: blacklist each session token
     * in Redis (TTL matching remaining session lifetime) then delete the
     * session rows. Implements UC11.3 step 3 ("xóa session + thu hồi token").
     */
    private async revokeAllSessions(userId: string): Promise<void> {
        const sessions = await this.sessionService.findAllByUserId(userId);
        const now = Date.now();

        await Promise.all(
            sessions.map((session) => {
                const ttlSeconds = Math.max(
                    1,
                    Math.ceil((new Date(session.expiresAt).getTime() - now) / 1000),
                );
                return this.tokenBlacklistService.blacklistToken(
                    session.token,
                    ttlSeconds,
                );
            }),
        );

        if (sessions.length > 0) {
            await this.sessionService.deleteAllByUserId(userId);
        }

        this.logger.log({
            msg: 'user.sessionsRevoked',
            userId,
            revokedCount: sessions.length,
        });
    }

    updateUser(id: string, user: UpdateUserDto) {
        return this.userRepository.update({ id }, user);
    }

    async verifyUser(email: string) {
        const user = await this.userRepository.findOne({
            where: { email: email },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        return this.userRepository.update(
            {
                id: user.id,
            },
            {
                emailVerified: true,
                emailVerifiedAt: new Date(),
            },
        );
    }

    /**
     * Lock / soft-delete a user account.
     *
     * Implements UC11.3: sets `deletedAt` (soft delete, matches entity's
     * @DeleteDateColumn) instead of hard-deleting the row, then revokes all
     * active sessions and blacklists their tokens so access is cut off
     * immediately on the next request.
     */
    async deleteUser(id: string) {
        const user = await this.userRepository.findOne({ where: { id } });
        if (!user) {
            throw new NotFoundException('User not found');
        }

        await this.userRepository.softDelete({ id });
        await this.revokeAllSessions(id);

        return { success: true };
    }

    getUser(id: string) {
        return this.userRepository.findOne({ where: { id } });
    }

    getAllUsers() {
        return this.userRepository.find();
    }

    async getUsersPaginated(query: QueryUserDto) {
        const page = Math.max(1, Number(query.page || 1));
        const limit = Math.max(1, Math.min(Number(query.limit || 10), 100));
        const skip = (page - 1) * limit;

        const qb = this.userRepository.createQueryBuilder('user');

        if (query.search) {
            qb.where('user.name ILIKE :search OR user.email ILIKE :search', {
                search: `%${query.search}%`,
            });
        }

        if (query.role) {
            qb.andWhere('user.role = :role', { role: query.role });
        }

        qb.orderBy('user.createdAt', 'DESC').skip(skip).take(limit);

        const [items, totalItems] = await qb.getManyAndCount();

        return {
            items,
            page,
            pageSize: limit,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
        };
    }

    async updateUserRole(id: string, role: string) {
        const user = await this.getUser(id);
        if (!user) {
            throw new NotFoundException('User not found');
        }
        await this.userRepository.update({ id }, { role: role as UserRole });
        return this.getUser(id);
    }
}
