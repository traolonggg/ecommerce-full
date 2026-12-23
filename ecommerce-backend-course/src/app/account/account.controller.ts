import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    Put,
    Query,
    Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { RequireRoles } from 'src/core/decorators/roles-with-guard.decorator';
import { UserRole } from 'src/shared/types/enums';
import { AccountService } from './account.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { apiNotFound } from '../../shared/helpers/api-i18n';

@ApiTags('Tài khoản hệ thống (Admin)')
@Controller('account')
export class AccountController {
    constructor(private readonly accountService: AccountService) {}

    @Post('change-password')
    @ApiOperation({
        summary: 'Đổi mật khẩu (UC04.1)',
        operationId: 'account_change_password',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: {
            example: {
                success: true,
                message: 'Password changed successfully',
            },
        },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.CUSTOMER, UserRole.ADMIN)
    async changePassword(@Body() dto: ChangePasswordDto, @Req() req: any) {
        const userId = req.user?.id;
        if (!userId) {
            apiNotFound('errors.common.userNotFound');
        }
        return this.accountService.changePassword(userId, dto);
    }

    @Post()
    @ApiOperation({
        summary: 'Tạo tài khoản (admin)',
        operationId: 'account_create',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.entity },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    create(@Body() dto: CreateAccountDto) {
        return this.accountService.create(dto);
    }

    @Put(':id')
    @ApiOperation({
        summary: 'Cập nhật tài khoản theo id',
        operationId: 'account_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.entity },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    update(@Param('id') id: string, @Body() dto: UpdateAccountDto) {
        return this.accountService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Xóa tài khoản theo id',
        operationId: 'account_remove',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.remove },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    remove(@Param('id') id: string) {
        return this.accountService.remove(id);
    }

    @Get()
    @ApiOperation({
        summary: 'Danh sách tất cả tài khoản',
        operationId: 'account_find_all',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.list },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    findAll() {
        return this.accountService.findAll();
    }

    @Get('page')
    @ApiOperation({
        summary: 'Danh sách tài khoản có phân trang',
        operationId: 'account_find_page',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.page },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    findPage(
        @Query('pageNumber') pageNumber = '1',
        @Query('pageSize') pageSize = '10',
    ) {
        const page = Number(pageNumber) || 1;
        const size = Number(pageSize) || 10;
        return this.accountService.findPage(page, size);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Chi tiết một tài khoản',
        operationId: 'account_find_one',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.account.entity },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    findOne(@Param('id') id: string) {
        return this.accountService.findOne(id);
    }
}
