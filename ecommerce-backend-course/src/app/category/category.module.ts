import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../category/entities/category.entity';
import { Product } from '../product/entities/product.entity';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { GuestModule } from '../guest/guest.module';
import { I18nModule } from '../i18n/i18n.module';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Category]),
        TypeOrmModule.forFeature([Product]),
        I18nModule,
        SupabaseModule,
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        GuestModule,
    ],
    controllers: [CategoryController],
    providers: [
        CategoryService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [CategoryService],
})
export class CategoryModule {}
