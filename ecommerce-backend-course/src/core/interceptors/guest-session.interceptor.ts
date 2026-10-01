import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Response } from 'express';
import {
    GUEST_SESSION_COOKIE_NAME,
    guestSessionCookieOptions,
} from '../../shared/constants/guest-session-cookie';

@Injectable()
export class GuestSessionInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse<Response>();

        if (request.guestSessionToken) {
            response.cookie(
                GUEST_SESSION_COOKIE_NAME,
                request.guestSessionToken,
                guestSessionCookieOptions(),
            );
        }

        return next.handle();
    }
}
