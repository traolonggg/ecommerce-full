import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';
import { ProductModule } from '../product/product.module';
import { CategoryModule } from '../category/category.module';
import { CouponModule } from '../coupon/coupon.module';
import { AuthModule } from '../auth/auth.module';
import { Order } from '../order/entities/order.entity';
import { Setting } from '../dashboard/entities/setting.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([Order, Setting]),
        ProductModule,
        CategoryModule,
        CouponModule,
        AuthModule,
    ],
    controllers: [ChatbotController],
    providers: [ChatbotService],
    exports: [ChatbotService],
})
export class ChatbotModule {}

