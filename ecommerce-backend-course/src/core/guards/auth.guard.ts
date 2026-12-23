import {
    Injectable,
    CanActivate,
    ExecutionContext,
    Inject,
    forwardRef,
    Logger,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { UserService } from '../../app/user/user.service';
import { GuestService } from '../../app/guest/guest.service';
import { SessionAuthService } from '../../app/auth/session-auth.service';
import { TokenBlacklistService } from '../../app/session/token-blacklist.service';
import { ROLES_KEY } from '../decorators/role.decorator';
import { UserRole } from '../../shared/types/enums';
import { extractSessionTokenFromHeaders } from '../../shared/utils/request-session.util';

@Injectable()
export class AuthGuard implements CanActivate {
    private readonly logger = new Logger(AuthGuard.name);

    constructor(
        private userService: UserService,
        @Inject(forwardRef(() => GuestService))
        private guestService: GuestService,
        private sessionAuth: SessionAuthService,
        private reflector: Reflector,
        private tokenBlacklist: TokenBlacklistService,
        private configService: ConfigService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();

        const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        const allowsUnregistered =
            requiredRoles && requiredRoles.includes(UserRole.UNREGISTERED);

        // Extract token and check blacklist (UC11.3)
        const secret = this.configService.get<string>('BETTER_AUTH_SECRET');
        if (secret) {
            const token = extractSessionTokenFromHeaders(request.headers, secret);
            if (token) {
                const isBlacklisted = await this.tokenBlacklist.isBlacklisted(token);
                if (isBlacklisted) {
                    this.logger.debug('Token has been revoked - request denied');
                    throw new UnauthorizedException('Token has been revoked');
                }
            }
        }

        const fullUser = await this.sessionAuth.resolveAuthenticatedUser(
            request.headers,
        );

        if (fullUser) {
            request.user = fullUser;
            return true;
        }

        if (allowsUnregistered) {
            try {
                const { user, token } =
                    await this.guestService.createGuestUserAndSession();

                request.user = user;
                request.guestSessionToken = token;

                return true;
            } catch (error) {
                this.logger.warn(
                    `Failed to create guest user: ${error.message}`,
                );
                return false;
            }
        }

        this.logger.debug('No valid session — request denied');
        return false;
    }
}
