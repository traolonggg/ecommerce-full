import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { I18nModule as NestI18nModule } from 'nestjs-i18n';
import { TypeOrmModule } from '@nestjs/typeorm';
import { I18nThrottlerGuard } from './core/guards/i18n-throttler.guard';
import { SharedModule } from './shared/shared.module';
import { AuthModule } from './app/auth/auth.module';
import { UserModule } from './app/user/user.module';
import { EmailModule } from './app/email/email.module';
import { SessionModule } from './app/session/session.module';
import { CategoryModule } from './app/category/category.module';
import { ProductModule } from './app/product/product.module';
import { ProductImageModule } from './app/product-image/product-image.module';
import { OrderModule } from './app/order/order.module';
import { PaymentModule } from './app/payment/payment.module';
import { AccountModule } from './app/account/account.module';
import { CouponModule } from './app/coupon/coupon.module';
import { ProfileModule } from './app/profile/profile.module';
import { WishlistModule } from './app/wishlist/wishlist.module';
import { AllExceptionsFilter } from './core/filters/all-exceptions.filter';
import { appI18nValidationExceptionFilter } from './core/filters/i18n-validation.filter';
import { nestI18nConfig } from './config/nest-i18n.config';
import { DashboardModule } from './app/dashboard/dashboard.module';
import { I18nModule as CatalogI18nModule } from './app/i18n/i18n.module';
import { ChatbotModule } from './app/chatbot/chatbot.module';
import { HealthModule } from './app/health/health.module';
import { validateEnv } from './config/env.validation';
import { allConfigs } from './config/configuration';
import { AppThrottlerModule } from './config/throttler/throttler.module';
import { PinoLoggerModule } from './config/logger/logger.module';
import { TypeOrmConfigService } from './config/database/typeorm-config.service';
import { CorrelationIdMiddleware } from './core/middleware/correlation-id.middleware';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            cache: true,
            validate: validateEnv,
            load: allConfigs,
            envFilePath:
                process.env.NODE_ENV === 'production'
                    ? ['.env.prod', '.env']
                    : ['.env.dev', '.env'],
        }),
        SharedModule, // Global module for RedisService
        PinoLoggerModule,
        NestI18nModule.forRoot(nestI18nConfig),
        AppThrottlerModule,
        TypeOrmModule.forRootAsync({
            useClass: TypeOrmConfigService,
        }),
        AuthModule,
        UserModule,
        SessionModule,
        EmailModule,
        CategoryModule,
        ProductModule,
        ProductImageModule,
        OrderModule,
        PaymentModule,
        AccountModule,
        CouponModule,
        ProfileModule,
        DashboardModule,
        CatalogI18nModule,
        WishlistModule,
        ChatbotModule,
        HealthModule,
    ],
    providers: [
        {
            provide: APP_GUARD,
            useClass: I18nThrottlerGuard,
        },
        {
            provide: APP_FILTER,
            useValue: appI18nValidationExceptionFilter,
        },
        {
            provide: APP_FILTER,
            useClass: AllExceptionsFilter,
        },
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer): void {
        consumer.apply(CorrelationIdMiddleware).forRoutes('*');
    }
}
