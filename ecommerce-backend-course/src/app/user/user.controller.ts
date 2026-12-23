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
    Req,
} from '@nestjs/common';
import { apiBadRequest, apiUnauthorized } from '../../shared/helpers/api-i18n';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { UserService } from './user.service';
import { UserRole } from '../../shared/types/enums';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { QueryUserDto } from './dto/query-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@ApiTags('Người dùng (User)')
@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Get()
    @ApiOperation({
        summary: 'Danh sách người dùng phân trang (Admin only)',
        operationId: 'user_find_all_paginated',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async getUsers(@Query() query: QueryUserDto) {
        return this.userService.getUsersPaginated(query);
    }

    @Get('get-user')
    @ApiOperation({
        summary: 'Lấy thông tin user theo query id (yêu cầu session)',
        operationId: 'user_get_by_id',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.user.getUser },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER)
    async getUser(@Query('id') id: string, @Req() req: any) {
        if (!req.user) {
            apiUnauthorized('errors.common.authRequired');
        }

        if (!id) {
            apiBadRequest('errors.common.idRequired');
        }

        return this.userService.getUser(id);
    }

    @Patch(':id/role')
    @ApiOperation({
        summary: 'Cập nhật vai trò người dùng (Admin only)',
        operationId: 'user_update_role',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async updateRole(
        @Param('id') id: string,
        @Body() dto: UpdateUserRoleDto,
        @Req() req: any,
    ) {
        // UC11.3 exception flow: admin cannot demote their own account
        if (req.user?.id === id) {
            apiBadRequest('errors.user.cannotModifySelf');
        }
        return this.userService.updateUserRole(id, dto.role);
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Khoá (xoá mềm) người dùng (Admin only)',
        operationId: 'user_delete',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    async deleteUser(@Param('id') id: string, @Req() req: any) {
        // UC11.3 exception flow: admin cannot lock their own account
        if (req.user?.id === id) {
            apiBadRequest('errors.user.cannotModifySelf');
        }
        return this.userService.deleteUser(id);
    }
}
