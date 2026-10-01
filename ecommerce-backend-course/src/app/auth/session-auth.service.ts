import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from './entities/session.entity';
import { User } from '../user/entities/user.entity';
import { UserService } from '../user/user.service';
import { GuestService } from '../guest/guest.service';
import { extractSessionTokenFromHeaders } from '../../shared/utils/request-session.util';

@Injectable()
export class SessionAuthService {
    constructor(
        @InjectRepository(Session)
        private readonly sessionRepo: Repository<Session>,
        private readonly configService: ConfigService,
        private readonly userService: UserService,
        private readonly guestService: GuestService,
    ) {}

    async resolveAuthenticatedUser(
        headers: Record<string, string | string[] | undefined>,
    ): Promise<User | null> {
        const ctx = await this.resolveSessionContext(headers);
        return ctx?.user ?? null;
    }

    async resolveSessionContext(
        headers: Record<string, string | string[] | undefined>,
    ): Promise<{
        session: Pick<Session, 'token' | 'expiresAt' | 'id'>;
        user: User;
    } | null> {
        const secret = this.configService.get<string>('BETTER_AUTH_SECRET');
        if (!secret) return null;

        const token = extractSessionTokenFromHeaders(headers, secret);
        if (!token) return null;

        const row = await this.sessionRepo.findOne({
            where: { token },
            relations: ['user'],
        });

        if (row && row.expiresAt > new Date() && row.userId) {
            let user: User;
            try {
                user = await this.userService.getUser(row.userId);
            } catch {
                user = row.user ?? null;
            }
            if (!user && row.user) {
                user = row.user;
            }
            if (!user) {
                return null;
            }

            return {
                session: {
                    id: row.id,
                    token: row.token,
                    expiresAt: row.expiresAt,
                },
                user,
            };
        }

        const guestCtx =
            await this.guestService.resolveGuestSessionContext(token);
        if (!guestCtx) {
            return null;
        }

        return {
            session: {
                id: guestCtx.session.id,
                token: guestCtx.session.token,
                expiresAt: guestCtx.session.expiresAt,
            },
            user: guestCtx.user,
        };
    }
}
