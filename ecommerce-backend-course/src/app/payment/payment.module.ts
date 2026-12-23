import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../payment/entities/payment.entity';
import { Order } from '../order/entities/order.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { Product } from '../product/entities/product.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { Coupon } from '../coupon/entities/coupon.entity';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { SessionModule } from '../session/session.module';
import { UserService } from '../user/user.service';
import { EmailModule } from '../email/email.module';
import { PayosService } from './payos.service';
import { ConfigModule } from '@nestjs/config';
import { GuestModule } from '../guest/guest.module';
import { OrderModule } from '../order/order.module';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
    imports: [
        OrderModule,
        SupabaseModule,
        SessionModule, // Added for TokenBlacklistService
        ConfigModule,
        TypeOrmModule.forFeature([Payment]),
        TypeOrmModule.forFeature([Order]),
        TypeOrmModule.forFeature([OrderItem]),
        TypeOrmModule.forFeature([Product]),
        TypeOrmModule.forFeature([ProductVariant]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        TypeOrmModule.forFeature([Coupon]),
        EmailModule,
        GuestModule,
    ],
    controllers: [PaymentController],
    providers: [
        PaymentService,
        PayosService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        UserService,
    ],
})
export class PaymentModule {}
