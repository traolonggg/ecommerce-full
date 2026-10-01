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
    ApiCreatedResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@ApiTags('Hồ sơ & địa chỉ (Profile)')
@Controller('profile')
export class ProfileController {
    constructor(private readonly profileService: ProfileService) {}

    @Get()
    @ApiOperation({
        summary: 'Xem hồ sơ người dùng đang đăng nhập',
        operationId: 'profile_get',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.get },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    getProfile(@Req() req: { user: { id: string } }) {
        return this.profileService.getProfile(req.user.id);
    }

    @Patch()
    @ApiOperation({
        summary: 'Cập nhật hồ sơ',
        operationId: 'profile_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.get },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    updateProfile(
        @Req() req: { user: { id: string } },
        @Body() dto: UpdateProfileDto,
    ) {
        return this.profileService.updateProfile(req.user.id, dto);
    }

    @Get('addresses')
    @ApiOperation({
        summary: 'Danh sách địa chỉ giao hàng',
        operationId: 'profile_list_addresses',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.addresses },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    listAddresses(@Req() req: { user: { id: string } }) {
        return this.profileService.listAddresses(req.user.id);
    }

    @Post('addresses')
    @ApiOperation({
        summary: 'Thêm địa chỉ mới',
        operationId: 'profile_create_address',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.addressOne },
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    createAddress(
        @Req() req: { user: { id: string } },
        @Body() dto: CreateAddressDto,
    ) {
        return this.profileService.createAddress(req.user.id, dto);
    }

    @Patch('addresses/:id')
    @ApiOperation({
        summary: 'Cập nhật địa chỉ',
        operationId: 'profile_update_address',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.addressOne },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    updateAddress(
        @Req() req: { user: { id: string } },
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateAddressDto,
    ) {
        return this.profileService.updateAddress(req.user.id, id, dto);
    }

    @Delete('addresses/:id')
    @ApiOperation({
        summary: 'Xóa địa chỉ',
        operationId: 'profile_remove_address',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    removeAddress(
        @Req() req: { user: { id: string } },
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.profileService.removeAddress(req.user.id, id);
    }

    @Get('orders')
    @ApiOperation({
        summary: 'Lịch sử đơn hàng (phân trang)',
        operationId: 'profile_order_history',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.profile.orderHistory },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    orderHistory(
        @Req() req: { user: { id: string } },
        @Query('pageNumber') pageNumber = '1',
        @Query('pageSize') pageSize = '10',
    ) {
        const page = Number(pageNumber) || 1;
        const size = Number(pageSize) || 10;
        return this.profileService.getOrderHistory(req.user.id, page, size);
    }
}
