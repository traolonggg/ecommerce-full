import {
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Query,
    Req,
} from '@nestjs/common';
import { apiBadRequest, apiUnauthorized } from '../../shared/helpers/api-i18n';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { UserService } from './user.service';
import { UserRole } from 'src/shared/types/enums';
import { RequireRoles } from 'src/core/decorators/roles-with-guard.decorator';

@ApiTags('Người dùng (User)')
@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) {}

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
}
