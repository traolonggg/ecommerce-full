import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wishlist } from './entities/wishlist.entity';
import { Product } from '../product/entities/product.entity';
import { WishlistService } from './wishlist.service';
import { WishlistController } from './wishlist.controller';
import { RolesGuard } from '../../core/guards/role.guard';
import { AuthGuard } from '../../core/guards/auth.guard';
import { SessionAuthService } from '../auth/session-auth.service';
import { SessionService } from '../session/session.service';
import { UserService } from '../user/user.service';
import { Session } from '../auth/entities/session.entity';
import { User } from '../user/entities/user.entity';
import { GuestModule } from '../guest/guest.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Wishlist, Product, Session, User]),
        GuestModule,
    ],
    controllers: [WishlistController],
    providers: [
        WishlistService,
        RolesGuard,
        AuthGuard,
        SessionAuthService,
        SessionService,
        UserService,
    ],
    exports: [WishlistService],
})
export class WishlistModule {}
