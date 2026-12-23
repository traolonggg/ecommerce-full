import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    Query,
    ParseIntPipe,
    Post,
    Put,
    Req,
} from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import {
    ApiCreatedResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { AddOrderItemDto } from './dto/add-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { UserRole } from '../../shared/types/enums';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { OrderPageQueryDto } from './dto/order-page-query.dto';
import { ApplyCouponDto } from './dto/apply-coupon.dto';
import { ClaimGuestOrderDto } from './dto/claim-guest-order.dto';
import { extractGuestCookieToken } from '../../shared/utils/request-session.util';

@ApiTags('Đơn hàng & giỏ (Orders)')
@Controller('orders')
export class OrderController {
    constructor(private readonly orderService: OrderService) {}

    @Post('claim-guest')
    @ApiOperation({
        summary:
            'Gắn đơn guest (cookie) vào tài khoản đã đăng nhập (Google / email)',
        operationId: 'order_claim_guest',
    })
    @ApiOkResponse({
        description: 'Đơn sau khi cập nhật user_id',
        schema: { example: ResEx.order.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.CUSTOMER)
    async claimGuestOrder(@Body() dto: ClaimGuestOrderDto, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        const guestToken = extractGuestCookieToken(req.headers);
        return this.orderService.claimGuestOrderForLoggedInUser(
            userId,
            guestToken,
            dto.orderId,
        );
    }

    @Post()
    @ApiOperation({
        summary: 'Tạo đơn hàng / giỏ mới',
        operationId: 'order_create',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.one },
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async create(@Body() dto: CreateOrderDto, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.create(userId, dto);
    }

    @Get()
    @ApiOperation({
        summary: 'Danh sách đơn hàng của user hiện tại',
        operationId: 'order_find_all',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.list },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async findAll(@Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.findAll(userId);
    }

    @Get('page')
    @ApiOperation({
        summary: 'Danh sách đơn có phân trang (theo role)',
        operationId: 'order_find_page',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.page },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async findPage(@Query() query: OrderPageQueryDto, @Req() req: any) {
        const userId = req.user?.id;
        const role = req.user?.role;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.findPage(userId, query, role);
    }

    @Get('cart')
    @ApiOperation({
        summary: 'Lấy giỏ hàng hiện tại (tạo mới nếu chưa có)',
        operationId: 'order_get_cart',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi (giỏ / đơn draft)',
        schema: { example: ResEx.order.cart },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async getCurrentCart(@Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        const cart = await this.orderService.findCurrentCart(userId);
        if (!cart) {
            return this.orderService.create(userId, {});
        }
        return cart;
    }

    @Post(':id/coupon')
    @ApiOperation({
        summary: 'Áp dụng mã giảm giá cho đơn',
        operationId: 'order_apply_coupon',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.couponApply },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async applyCoupon(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: ApplyCouponDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.applyCoupon(id, userId, dto.code);
    }

    @Delete(':id/coupon')
    @ApiOperation({
        summary: 'Gỡ mã giảm giá khỏi đơn',
        operationId: 'order_remove_coupon',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.couponRemove },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async removeCoupon(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.removeCoupon(id, userId);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Chi tiết đơn hàng theo id',
        operationId: 'order_find_one',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.findOne(id, user.id, user.role);
    }

    @Get(':id/detailed')
    @ApiOperation({
        summary: 'Chi tiết đơn đầy đủ (line items, v.v.)',
        operationId: 'order_find_one_detailed',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async findOneDetailed(
        @Param('id', ParseIntPipe) id: number,
        @Req() req: any,
    ) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.findOneDetailed(id, user.id, user.role);
    }

    @Put(':id')
    @ApiOperation({
        summary: 'Cập nhật đơn hàng',
        operationId: 'order_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateOrderDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.update(id, userId, dto);
    }

    @Patch(':id/status')
    @ApiOperation({
        summary: 'Admin cập nhật trạng thái đơn hàng',
        operationId: 'order_update_status',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async updateStatus(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateOrderStatusDto,
        @Req() req: any,
    ) {
        return this.orderService.updateStatusByAdmin(id, req.user.id, dto);
    }

    @Post(':id/cancel')
    @ApiOperation({
        summary: 'Hủy đơn hàng (UC07.3 - Stock will be restored)',
        operationId: 'order_cancel',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: {
            example: {
                success: true,
                message: 'Order cancelled successfully. Stock has been restored.',
            },
        },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async cancelOrder(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.cancelOrder(id, userId);
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Xóa đơn hàng',
        operationId: 'order_remove',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.remove(id, userId);
    }

    @Post(':id/items')
    @ApiOperation({
        summary: 'Thêm dòng hàng vào đơn',
        operationId: 'order_add_item',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.item },
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async addOrderItem(
        @Param('id', ParseIntPipe) orderId: number,
        @Body() dto: AddOrderItemDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.addOrderItem(orderId, userId, dto);
    }

    @Put(':id/items/:itemId')
    @ApiOperation({
        summary: 'Cập nhật dòng hàng trong đơn',
        operationId: 'order_update_item',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.order.item },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async updateOrderItem(
        @Param('id', ParseIntPipe) orderId: number,
        @Param('itemId', ParseIntPipe) itemId: number,
        @Body() dto: UpdateOrderItemDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.updateOrderItem(orderId, itemId, userId, dto);
    }

    @Delete(':id/items/:itemId')
    @ApiOperation({
        summary: 'Xóa dòng hàng khỏi đơn',
        operationId: 'order_remove_item',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    async removeOrderItem(
        @Param('id', ParseIntPipe) orderId: number,
        @Param('itemId', ParseIntPipe) itemId: number,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.orderService.removeOrderItem(orderId, itemId, userId);
    }
}
