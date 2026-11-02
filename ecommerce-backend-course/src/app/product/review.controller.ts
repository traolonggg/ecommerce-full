import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    Req,
} from '@nestjs/common';
import {
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { ReviewService } from './review.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { QueryReviewDto } from './dto/query-review.dto';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';
import { apiNotFound } from '../../shared/helpers/api-i18n';

@ApiTags('Review / Đánh giá sản phẩm')
@Controller('products')
export class ReviewController {
    constructor(private readonly reviewService: ReviewService) {}

    /**
     * POST /products/:id/reviews
     * Tạo review (yêu cầu đã đăng nhập + đã mua sản phẩm)
     */
    @Post(':id/reviews')
    @ApiOperation({
        summary: 'Tạo đánh giá sản phẩm',
        operationId: 'review_create',
    })
    @ApiOkResponse({ description: 'Review vừa tạo' })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.CUSTOMER, UserRole.ADMIN)
    async create(
        @Param('id', ParseIntPipe) productId: number,
        @Body() dto: CreateReviewDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.reviewService.create(userId, productId, dto);
    }

    /**
     * GET /products/:id/reviews
     * Lấy danh sách review (public)
     */
    @Get(':id/reviews')
    @ApiOperation({
        summary: 'Danh sách đánh giá sản phẩm',
        operationId: 'review_list',
    })
    @ApiOkResponse({ description: 'Danh sách review phân trang' })
    @HttpCode(HttpStatus.OK)
    async findAll(
        @Param('id', ParseIntPipe) productId: number,
        @Query() query: QueryReviewDto,
    ) {
        return this.reviewService.findAll(productId, query);
    }

    /**
     * PATCH /products/:productId/reviews/:reviewId
     * Cập nhật review (chủ sở hữu)
     */
    @Patch(':productId/reviews/:reviewId')
    @ApiOperation({
        summary: 'Cập nhật đánh giá',
        operationId: 'review_update',
    })
    @ApiOkResponse({ description: 'Review sau khi cập nhật' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.CUSTOMER, UserRole.ADMIN)
    async update(
        @Param('productId', ParseIntPipe) productId: number,
        @Param('reviewId', ParseIntPipe) reviewId: number,
        @Body() dto: UpdateReviewDto,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        const userRole = req.user?.role;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.reviewService.update(userId, productId, reviewId, dto, userRole);
    }

    /**
     * DELETE /products/:productId/reviews/:reviewId
     * Xoá review (chủ sở hữu / admin)
     */
    @Delete(':productId/reviews/:reviewId')
    @ApiOperation({
        summary: 'Xoá đánh giá',
        operationId: 'review_remove',
    })
    @ApiOkResponse({ description: '{ success: true }' })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.CUSTOMER, UserRole.ADMIN)
    async remove(
        @Param('productId', ParseIntPipe) productId: number,
        @Param('reviewId', ParseIntPipe) reviewId: number,
        @Req() req: any,
    ) {
        const userId = req.user?.id;
        const userRole = req.user?.role;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.reviewService.remove(userId, productId, reviewId, userRole);
    }
}
