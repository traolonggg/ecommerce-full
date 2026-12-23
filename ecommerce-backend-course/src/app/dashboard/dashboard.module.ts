import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../order/entities/order.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { Product } from '../product/entities/product.entity';
import { Setting } from './entities/setting.entity';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Order, OrderItem, Product, Setting]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        GuestModule,
    ],
    controllers: [DashboardController],
    providers: [
        DashboardService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
})
export class DashboardModule {}
