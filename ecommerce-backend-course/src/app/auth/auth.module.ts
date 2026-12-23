import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SessionAuthService } from './session-auth.service';
import { User } from '../user/entities/user.entity';
import { Session } from '../auth/entities/session.entity';
import { Verification } from '../auth/entities/verification.entity';
import { UserService } from '../user/user.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([User, Session, Verification]),
        GuestModule,
    ],
    controllers: [AuthController],
    providers: [
        AuthService,
        SessionAuthService,
        UserService,
        SessionService,
        TokenBlacklistService,
    ],
    exports: [
        AuthService,
        SessionAuthService,
        UserService,
        SessionService,
        TokenBlacklistService,
    ],
})
export class AuthModule {}
