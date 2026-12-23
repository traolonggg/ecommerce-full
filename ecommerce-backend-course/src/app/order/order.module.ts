import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../order/entities/order.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { OrderStatusHistory } from '../order/entities/order-status-history.entity';
import { CartItem } from '../order/entities/cart-item.entity';
import { Product } from '../product/entities/product.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { Payment } from '../payment/entities/payment.entity';
import { ProductImage } from '../product-image/entities/product-image.entity';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { GuestModule } from '../guest/guest.module';
import { CouponModule } from '../coupon/coupon.module';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
    imports: [
        CouponModule,
        SupabaseModule,
        TypeOrmModule.forFeature([
            Order,
            OrderItem,
            OrderStatusHistory,
            CartItem,
            Product,
            ProductVariant,
            Payment,
            ProductImage,
            Session,
            User,
        ]),
        GuestModule,
    ],
    controllers: [OrderController],
    providers: [
        OrderService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [OrderService],
})
export class OrderModule {}
