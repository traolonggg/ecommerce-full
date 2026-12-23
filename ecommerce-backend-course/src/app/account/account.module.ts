import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../account/entities/account.entity';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { AccountService } from './account.service';
import { AccountController } from './account.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Account]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        GuestModule,
    ],
    controllers: [AccountController],
    providers: [
        AccountService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [AccountService],
})
export class AccountModule {}
