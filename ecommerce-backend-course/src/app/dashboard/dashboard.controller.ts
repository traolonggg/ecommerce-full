import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '../../shared/types/enums';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { DashboardService } from './dashboard.service';
import {
    DashboardRangeQueryDto,
    TopProductsQueryDto,
} from './dto/dashboard-range-query.dto';

@ApiTags('Dashboard (Admin)')
@Controller('dashboard')
export class DashboardController {
    constructor(private readonly dashboardService: DashboardService) {}

    @Get('summary')
    @ApiOperation({
        summary: 'Chỉ số tổng quan (đơn, doanh thu, SP mới…)',
        operationId: 'dashboard_summary',
    })
    @ApiOkResponse({ description: 'Tổng hợp KPI trong khoảng thời gian' })
    @RequireRoles(UserRole.ADMIN)
    async summary(@Query() query: DashboardRangeQueryDto) {
        return this.dashboardService.getSummary(query.from, query.to);
    }

    @Get('orders-by-day')
    @ApiOperation({
        summary: 'Số đơn theo ngày (loại trừ giỏ draft)',
        operationId: 'dashboard_orders_by_day',
    })
    @ApiOkResponse({ description: 'Chuỗi thời gian' })
    @RequireRoles(UserRole.ADMIN)
    async ordersByDay(@Query() query: DashboardRangeQueryDto) {
        return this.dashboardService.getOrdersByDay(query.from, query.to);
    }

    @Get('revenue-by-day')
    @ApiOperation({
        summary: 'Doanh thu đã thanh toán theo ngày',
        operationId: 'dashboard_revenue_by_day',
    })
    @ApiOkResponse({ description: 'Chuỗi thời gian' })
    @RequireRoles(UserRole.ADMIN)
    async revenueByDay(@Query() query: DashboardRangeQueryDto) {
        return this.dashboardService.getRevenueByDay(query.from, query.to);
    }

    @Get('order-status')
    @ApiOperation({
        summary: 'Phân bổ trạng thái đơn hàng',
        operationId: 'dashboard_order_status',
    })
    @ApiOkResponse({ description: 'Breakdown theo status' })
    @RequireRoles(UserRole.ADMIN)
    async orderStatus(@Query() query: DashboardRangeQueryDto) {
        return this.dashboardService.getOrderStatusBreakdown(
            query.from,
            query.to,
        );
    }

    @Get('top-products')
    @ApiOperation({
        summary: 'Sản phẩm bán chạy theo doanh thu dòng hàng',
        operationId: 'dashboard_top_products',
    })
    @ApiOkResponse({ description: 'Danh sách top N' })
    @RequireRoles(UserRole.ADMIN)
    async topProducts(@Query() query: TopProductsQueryDto) {
        return this.dashboardService.getTopProducts(
            query.from,
            query.to,
            query.limit,
        );
    }

    @Get('products-created-by-day')
    @ApiOperation({
        summary: 'Sản phẩm mới (theo ngày tạo)',
        operationId: 'dashboard_products_created',
    })
    @ApiOkResponse({ description: 'Chuỗi thời gian' })
    @RequireRoles(UserRole.ADMIN)
    async productsCreated(@Query() query: DashboardRangeQueryDto) {
        return this.dashboardService.getProductsCreatedByDay(
            query.from,
            query.to,
        );
    }

    @Get('revenue-by-category')
    @ApiOperation({
        summary: 'Doanh thu theo danh mục',
        operationId: 'dashboard_revenue_by_category',
    })
    @ApiOkResponse({ description: 'Top danh mục' })
    @RequireRoles(UserRole.ADMIN)
    async revenueByCategory(@Query() query: TopProductsQueryDto) {
        return this.dashboardService.getRevenueByCategory(
            query.from,
            query.to,
            query.limit,
        );
    }

    @Get('settings')
    @ApiOperation({
        summary: 'Lấy cấu hình hệ thống (Admin only)',
        operationId: 'dashboard_get_settings',
    })
    @RequireRoles(UserRole.ADMIN)
    async getSettings() {
        return this.dashboardService.getAllSettings();
    }

    @Get('settings/update')
    @ApiOperation({
        summary: 'Cập nhật cấu hình hệ thống (Admin only)',
        operationId: 'dashboard_update_setting',
    })
    @RequireRoles(UserRole.ADMIN)
    async updateSetting(
        @Query('key') key: string,
        @Query('value') value: string,
    ) {
        return this.dashboardService.updateSetting(key, value);
    }
}
