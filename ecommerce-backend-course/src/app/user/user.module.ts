import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { Notification } from '../user/entities/notification.entity';
import { UserController } from './user.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { AuthService } from '../auth/auth.service';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { Session } from '../auth/entities/session.entity';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([User, Notification]),
        TypeOrmModule.forFeature([Session]),
        GuestModule,
    ],
    controllers: [UserController],
    providers: [
        UserService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        AuthService,
        SessionService,
        TokenBlacklistService,
    ],
    exports: [
        UserService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        AuthService,
        SessionService,
        TokenBlacklistService,
    ],
})
export class UserModule {}
