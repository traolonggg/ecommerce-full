import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Coupon } from '../coupon/entities/coupon.entity';
import { CouponService } from './coupon.service';
import { CouponController } from './coupon.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Coupon]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        GuestModule,
    ],
    controllers: [CouponController],
    providers: [
        CouponService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [CouponService, TypeOrmModule],
})
export class CouponModule {}
