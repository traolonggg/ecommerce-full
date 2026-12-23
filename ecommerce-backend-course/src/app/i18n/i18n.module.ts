import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../category/entities/category.entity';
import { Product } from '../product/entities/product.entity';
import { ProductOption } from '../product/entities/product-option.entity';
import { ProductOptionValue } from '../product/entities/product-option-value.entity';
import { ProductAttribute } from '../product/entities/product-attribute.entity';
import { CategoryTranslation } from '../category/entities/category-translation.entity';
import { ProductTranslation } from '../product/entities/product-translation.entity';
import { ProductOptionTranslation } from '../product/entities/product-option-translation.entity';
import { ProductOptionValueTranslation } from '../product/entities/product-option-value-translation.entity';
import { ProductAttributeTranslation } from '../product/entities/product-attribute-translation.entity';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { GuestModule } from '../guest/guest.module';
import { I18nController } from './i18n.controller';
import { I18nService } from './i18n.service';
import { I18nResolverService } from './i18n-resolver.service';
import { LocaleService } from './locale.service';
import { Locale } from '../product/entities/locale.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Locale,
            Category,
            Product,
            ProductOption,
            ProductOptionValue,
            ProductAttribute,
            CategoryTranslation,
            ProductTranslation,
            ProductOptionTranslation,
            ProductOptionValueTranslation,
            ProductAttributeTranslation,
            Session,
            User,
        ]),
        GuestModule,
    ],
    controllers: [I18nController],
    providers: [
        LocaleService,
        I18nService,
        I18nResolverService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [LocaleService, I18nService, I18nResolverService],
})
export class I18nModule {}
