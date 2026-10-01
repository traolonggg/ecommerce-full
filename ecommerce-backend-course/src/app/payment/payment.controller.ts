import {
    Body,
    Controller,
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
import { apiNotFound } from '../../shared/helpers/api-i18n';
import {
    ApiCreatedResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { PaymentPageQueryDto } from './dto/payment-page-query.dto';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';
import { PayosWebhookDto } from './dto/payos-webhook.dto';

@ApiTags('Thanh toán (Payment & PayOS)')
@Controller('payments')
export class PaymentController {
    constructor(private readonly paymentService: PaymentService) {}

    @Get('page')
    @ApiOperation({
        summary: 'Danh sách thanh toán có phân trang',
        operationId: 'payment_find_page',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.page },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async findPage(@Query() query: PaymentPageQueryDto, @Req() req: any) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.paymentService.findPage(user.id, query, user.role);
    }

    @Post()
    @ApiOperation({
        summary: 'Tạo yêu cầu thanh toán',
        operationId: 'payment_create',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi (có thể kèm link PayOS)',
        schema: { example: ResEx.payment.create },
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async create(@Body() dto: CreatePaymentDto, @Req() req: any) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }

        return this.paymentService.createPayment(user.id, user.role, dto);
    }

    @Get(':id/status')
    @ApiOperation({
        summary: 'Trạng thái thanh toán theo id',
        operationId: 'payment_get_status',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.status },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async getStatus(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }

        return this.paymentService.getPaymentStatus(id, user.id, user.role);
    }

    @Patch(':id/complete')
    @ApiOperation({
        summary: 'Đánh dấu thanh toán hoàn tất (admin)',
        operationId: 'payment_mark_completed',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.detailed },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async markCompleted(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdatePaymentStatusDto,
        @Req() req: any,
    ) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }

        return this.paymentService.markPaymentCompleted(id, user.id, dto);
    }

    @Patch(':id/refund')
    @ApiOperation({
        summary: 'Đánh dấu hoàn tiền (admin)',
        operationId: 'payment_mark_refunded',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.detailed },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async markRefunded(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdatePaymentStatusDto,
        @Req() req: any,
    ) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }

        return this.paymentService.markPaymentRefunded(id, user.id, dto);
    }

    @Get(':id/detailed')
    @ApiOperation({
        summary: 'Chi tiết thanh toán đầy đủ',
        operationId: 'payment_find_one_detailed',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.detailed },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async findOneDetailed(
        @Param('id', ParseIntPipe) id: number,
        @Req() req: any,
    ) {
        const user = req.user;
        if (!user?.id) {
            apiNotFound('errors.common.userNotFound');
        }

        return this.paymentService.findOneDetailed(id, user.id, user.role);
    }

    @Post('webhook/payos')
    @ApiOperation({
        summary: 'Webhook PayOS (callback từ cổng thanh toán)',
        operationId: 'payment_payos_webhook',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.webhook },
    })
    @HttpCode(HttpStatus.OK)
    async handlePayosWebhook(@Body() dto: PayosWebhookDto) {
        return this.paymentService.handlePayosWebhook(dto);
    }

    @Get('return/payos')
    @ApiOperation({
        summary: 'Return URL PayOS sau khi user thanh toán (redirect browser)',
        operationId: 'payment_payos_return',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.payment.payosReturn },
    })
    @HttpCode(HttpStatus.OK)
    async handlePayosReturn(
        @Req() req: any,
    ): Promise<{ success: boolean; paymentId?: number; message?: string }> {
        const { code, id } = req.query;

        if (code && id) {
            try {
                const payment =
                    await this.paymentService.syncPaymentByPayOSCode(
                        Number(id),
                    );
                if (payment) {
                    return {
                        success: true,
                        paymentId: payment.id,
                        message: 'Thanh toán thành công',
                    };
                }
            } catch (error) {
                return {
                    success: false,
                    message: error.message || 'Không thể xử lý thanh toán',
                };
            }
        }

        return {
            success: false,
            message: 'Thông tin thanh toán không hợp lệ',
        };
    }
}
