import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../product/entities/product.entity';
import { Category } from '../category/entities/category.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { ProductOption } from '../product/entities/product-option.entity';
import { ProductOptionValue } from '../product/entities/product-option-value.entity';
import { VariantOptionValue } from '../product/entities/variant-option-value.entity';
import { ProductAttribute } from '../product/entities/product-attribute.entity';
import { Review } from '../product/entities/review.entity';
import { Order } from '../order/entities/order.entity';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { ProductElkController } from './product-elk.controller';
import { ProductSearchElkService } from './product-search-elk.service';
import { ProductSearchService } from './product-search.service';
import { ReviewService } from './review.service';
import { ReviewController } from './review.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../session/token-blacklist.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { ElasticsearchConfigModule } from '../elasticsearch/elasticsearch.module';
import { GuestModule } from '../guest/guest.module';
import { I18nModule } from '../i18n/i18n.module';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
    imports: [
        SupabaseModule,
        TypeOrmModule.forFeature([
            Product,
            ProductVariant,
            ProductOption,
            ProductOptionValue,
            VariantOptionValue,
            ProductAttribute,
            Review,
            Order,
        ]),
        TypeOrmModule.forFeature([Category]),
        TypeOrmModule.forFeature([Session]),
        TypeOrmModule.forFeature([User]),
        ElasticsearchConfigModule,
        GuestModule,
        I18nModule,
    ],
    controllers: [ProductController, ProductElkController, ReviewController],
    providers: [
        ProductService,
        ProductSearchService,
        ProductSearchElkService,
        ReviewService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        TokenBlacklistService,
        UserService,
    ],
    exports: [ProductService, ProductSearchService, ProductSearchElkService, ReviewService],
})
export class ProductModule {}
