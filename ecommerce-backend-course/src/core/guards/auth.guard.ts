import {
    Injectable,
    CanActivate,
    ExecutionContext,
    Inject,
    forwardRef,
    Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserService } from '../../app/user/user.service';
import { GuestService } from '../../app/guest/guest.service';
import { SessionAuthService } from '../../app/auth/session-auth.service';
import { ROLES_KEY } from '../decorators/role.decorator';
import { UserRole } from '../../shared/types/enums';

@Injectable()
export class AuthGuard implements CanActivate {
    private readonly logger = new Logger(AuthGuard.name);

    constructor(
        private userService: UserService,
        @Inject(forwardRef(() => GuestService))
        private guestService: GuestService,
        private sessionAuth: SessionAuthService,
        private reflector: Reflector,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();

        const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        const allowsUnregistered =
            requiredRoles && requiredRoles.includes(UserRole.UNREGISTERED);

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
