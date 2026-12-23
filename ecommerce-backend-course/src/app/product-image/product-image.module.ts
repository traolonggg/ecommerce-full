import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductImage } from '../product-image/entities/product-image.entity';
import { ProductImageService } from './product-image.service';
import { ProductImageController } from './product-image.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { SupabaseModule } from '../supabase/supabase.module';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([ProductImage]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        SupabaseModule,
        GuestModule,
    ],
    controllers: [ProductImageController],
    providers: [
        ProductImageService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [ProductImageService],
})
export class ProductImageModule {}
