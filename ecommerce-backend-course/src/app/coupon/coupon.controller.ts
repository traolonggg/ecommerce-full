import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { CouponService } from './coupon.service';
import { ValidateCouponDto } from './dto/validate-coupon.dto';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { CouponPageQueryDto } from './dto/coupon-page-query.dto';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';

@ApiTags('Mã giảm giá (Coupon)')
@Controller('coupons')
export class CouponController {
    constructor(private readonly couponService: CouponService) {}

    @Get('featured')
    @ApiOperation({
        summary: 'Danh sách coupon nổi bật / mới nhất đang hoạt động',
        operationId: 'coupon_featured',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi (mảng coupon)',
        schema: { example: ResEx.coupon.featured },
    })
    @HttpCode(HttpStatus.OK)
    async featured(@Query('limit') limit?: string) {
        const n = limit ? parseInt(limit, 10) : 8;
        const items = await this.couponService.findLatestActive(
            Number.isNaN(n) ? 8 : n,
        );
        return items.map((c) => ({
            id: c.id,
            code: c.code,
            description: c.description,
            discountType: c.discountType,
            discountValue: Number(c.discountValue),
            minOrderAmount: Number(c.minOrderAmount),
            maxDiscountAmount:
                c.maxDiscountAmount != null
                    ? Number(c.maxDiscountAmount)
                    : null,
            validFrom: c.validFrom,
            validUntil: c.validUntil,
        }));
    }

    @Post('validate')
    @ApiOperation({
        summary: 'Kiểm tra / xem trước mã coupon',
        operationId: 'coupon_validate',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.coupon.validate },
    })
    @HttpCode(HttpStatus.OK)
    async validate(@Body() dto: ValidateCouponDto) {
        return this.couponService.validatePreview(dto);
    }

    @Get('page')
    @ApiOperation({
        summary: '[Admin] Danh sách coupon có phân trang',
        operationId: 'coupon_admin_page',
    })
    @ApiOkResponse({ description: 'Trang coupon' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async adminPage(@Query() query: CouponPageQueryDto) {
        return this.couponService.findPage(query);
    }

    @Post()
    @ApiOperation({
        summary: '[Admin] Tạo coupon',
        operationId: 'coupon_admin_create',
    })
    @ApiOkResponse({ description: 'Coupon đã tạo' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async adminCreate(@Body() dto: CreateCouponDto) {
        return this.couponService.create(dto);
    }

    @Get(':id')
    @ApiOperation({
        summary: '[Admin] Chi tiết coupon',
        operationId: 'coupon_admin_one',
    })
    @ApiOkResponse({ description: 'Chi tiết coupon' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async adminOne(@Param('id', ParseIntPipe) id: number) {
        return this.couponService.findOneAdmin(id);
    }

    @Put(':id')
    @ApiOperation({
        summary: '[Admin] Cập nhật coupon',
        operationId: 'coupon_admin_update',
    })
    @ApiOkResponse({ description: 'Coupon đã cập nhật' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async adminUpdate(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateCouponDto,
    ) {
        return this.couponService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({
        summary: '[Admin] Xóa coupon (soft delete)',
        operationId: 'coupon_admin_remove',
    })
    @ApiOkResponse({
        description: 'Kết quả',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async adminRemove(@Param('id', ParseIntPipe) id: number) {
        return this.couponService.remove(id);
    }
}
