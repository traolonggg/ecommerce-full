import {
    Controller,
    Post,
    Get,
    HttpCode,
    HttpStatus,
    Query,
    Req,
    InternalServerErrorException,
} from '@nestjs/common';
import {
    ApiCreatedResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { AuthService } from './auth.service';
import { GuestService } from '../guest/guest.service';
import { UserService } from '../user/user.service';
import { SessionAuthService } from './session-auth.service';
import { Response } from 'express';
import {
    GUEST_SESSION_COOKIE_NAME,
    guestSessionCookieOptions,
} from '../../shared/constants/guest-session-cookie';

@ApiTags('Xác thực (Auth)')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly guestService: GuestService,
        private readonly userService: UserService,
        private readonly sessionAuth: SessionAuthService,
    ) {}

    private async sessionFromRequest(req: { headers: any }) {
        const ctx = await this.sessionAuth.resolveSessionContext(req.headers);
        if (!ctx) return null;
        return {
            user: {
                id: ctx.user.id,
                email: ctx.user.email,
                name: ctx.user.name,
                image: ctx.user.image,
                emailVerified: ctx.user.emailVerified,
                role: ctx.user.role,
            },
            session: {
                token: ctx.session.token,
                expiresAt: ctx.session.expiresAt,
            },
        };
    }

    @Get('verify-email')
    @ApiOperation({
        summary: 'Xác minh email qua token (query)',
        operationId: 'auth_verify_email',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.auth.verifyEmail },
    })
    async verifyEmail(
        @Query('token') token: string,
        @Query('email') email: string,
    ) {
        return this.authService.verifyEmailCustom(token, email);
    }

    @Get('me')
    @ApiOperation({
        summary: 'Lấy thông tin user hiện tại (Bearer hoặc cookie session)',
        operationId: 'auth_get_me',
    })
    @ApiOkResponse({
        description:
            'Ví dụ khi đã đăng nhập; khi không có session trả authenticated: false',
        schema: { example: ResEx.auth.me },
    })
    async getCurrentUser(@Req() req: any) {
        const session = await this.sessionFromRequest(req);
        if (!session?.user) {
            return {
                success: false,
                authenticated: false,
                message: 'Not authenticated',
                user: null,
            };
        }

        const fullUser = await this.userService.getUser(session.user.id);
        if (fullUser) {
            return {
                success: true,
                authenticated: true,
                user: {
                    id: fullUser.id,
                    email: fullUser.email,
                    name: fullUser.name,
                    image: fullUser.image,
                    emailVerified: fullUser.emailVerified,
                    role: fullUser.role,
                    phone: fullUser.phone,
                    birthday: fullUser.birthday,
                    gender: fullUser.gender,
                    createdAt: fullUser.createdAt,
                    updatedAt: fullUser.updatedAt,
                },
            };
        }

        return {
            success: true,
            authenticated: true,
            user: {
                id: session.user.id,
                email: session.user.email,
                name: session.user.name,
                image: session.user.image,
                emailVerified: session.user.emailVerified ?? false,
                role: session.user.role,
            },
        };
    }

    @Get('session')
    @ApiOperation({
        summary: 'Lấy session (token, hết hạn, user)',
        operationId: 'auth_get_session',
    })
    @ApiOkResponse({
        description: 'Ví dụ khi có session',
        schema: { example: ResEx.auth.session },
    })
    async getSession(@Req() req: any) {
        const session = await this.sessionFromRequest(req);
        if (!session?.session) {
            return {
                success: false,
                authenticated: false,
            };
        }

        return {
            success: true,
            authenticated: true,
            session: {
                token: session.session.token,
                expiresAt: session.session.expiresAt,
            },
            user: session.user,
        };
    }

    @Get('check')
    @ApiOperation({
        summary: 'Kiểm tra đã đăng nhập hay chưa',
        operationId: 'auth_check',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.auth.check },
    })
    async checkAuth(@Req() req: any) {
        const session = await this.sessionFromRequest(req);
        if (!session?.user) {
            return {
                authenticated: false,
                user: null,
            };
        }

        return {
            authenticated: true,
            user: session.user,
        };
    }

    @Post('guest')
    @ApiOperation({
        summary: 'Tạo session khách (guest) và set cookie',
        operationId: 'auth_create_guest',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi (kèm Set-Cookie)',
        schema: { example: ResEx.auth.guest },
    })
    @HttpCode(HttpStatus.CREATED)
    async createGuestSession(@Req() req: any) {
        const { user, token } =
            await this.guestService.createGuestUserAndSession();

        const res = req?.res as Response | undefined;
        if (!res) {
            throw new InternalServerErrorException(
                'Response context not found',
            );
        }

        res.cookie(
            GUEST_SESSION_COOKIE_NAME,
            token,
            guestSessionCookieOptions(),
        );

        return {
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            token: token,
        };
    }
}
