import {
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Post,
    Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags, ApiOkResponse } from '@nestjs/swagger';
import { WishlistService } from './wishlist.service';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';
import { apiUnauthorized } from '../../shared/helpers/api-i18n';

@ApiTags('Danh sách yêu thích (Wishlist)')
@Controller('wishlist')
export class WishlistController {
    constructor(private readonly wishlistService: WishlistService) {}

    @Get()
    @ApiOperation({ summary: 'Lấy danh sách yêu thích của người dùng hiện tại' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async getWishlist(@Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiUnauthorized('errors.common.authRequired');
        }
        return this.wishlistService.getWishlist(userId);
    }

    @Get('check/:productId')
    @ApiOperation({ summary: 'Kiểm tra sản phẩm có trong wishlist không' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async checkInWishlist(
        @Param('productId', ParseIntPipe) productId: number,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            return { isInWishlist: false };
        }
        const isInWishlist = await this.wishlistService.isInWishlist(
            userId,
            productId,
        );
        return { isInWishlist };
    }

    @Post(':productId')
    @ApiOperation({ summary: 'Thêm sản phẩm vào danh sách yêu thích' })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async addToWishlist(
        @Param('productId', ParseIntPipe) productId: number,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiUnauthorized('errors.common.authRequired');
        }
        return this.wishlistService.addToWishlist(userId, productId);
    }

    @Delete(':productId')
    @ApiOperation({ summary: 'Xoá sản phẩm khỏi danh sách yêu thích' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async removeFromWishlist(
        @Param('productId', ParseIntPipe) productId: number,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiUnauthorized('errors.common.authRequired');
        }
        return this.wishlistService.removeFromWishlist(userId, productId);
    }
}

