import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { Address } from '../profile/entities/address.entity';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { OrderModule } from '../order/order.module';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        OrderModule,
        TypeOrmModule.forFeature([User, Address]),
        TypeOrmModule.forFeature([Session]),
        GuestModule,
    ],
    controllers: [ProfileController],
    providers: [
        ProfileService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
})
export class ProfileModule {}
