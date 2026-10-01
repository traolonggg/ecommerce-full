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
} from '@nestjs/common';
import {
    ApiOkResponse,
    ApiOperation,
    ApiQuery,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { RequireRoles } from 'src/core/decorators/roles-with-guard.decorator';
import { UserRole } from 'src/shared/types/enums';
import { LocaleParam } from '../../core/decorators/locale.decorator';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';

@ApiTags('Danh mục (Category)')
@Controller('category')
export class CategoryController {
    constructor(private readonly categoryService: CategoryService) {}

    @Post()
    @ApiOperation({
        summary: 'Tạo danh mục',
        operationId: 'category_create',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.category.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    create(@Body() dto: CreateCategoryDto) {
        return this.categoryService.create(dto);
    }

    @Put(':id')
    @ApiOperation({
        summary: 'Cập nhật danh mục',
        operationId: 'category_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.category.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateCategoryDto,
    ) {
        return this.categoryService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Xóa danh mục',
        operationId: 'category_remove',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.categoryService.remove(id);
    }

    @Get()
    @ApiQuery({
        name: 'locale',
        required: false,
        description:
            'Mã locale active (bảng locales). Mặc định: query/cookie NEXT_LOCALE hoặc locale mặc định.',
    })
    @ApiOperation({
        summary: 'Danh sách danh mục',
        operationId: 'category_find_all',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.category.list },
    })
    @HttpCode(HttpStatus.OK)
    findAll(@LocaleParam() locale: SupportedLocale) {
        return this.categoryService.findAll(locale);
    }

    @Get(':id')
    @ApiQuery({
        name: 'locale',
        required: false,
        description:
            'Mã locale active (bảng locales). Mặc định: query/cookie NEXT_LOCALE hoặc locale mặc định.',
    })
    @ApiOperation({
        summary: 'Chi tiết một danh mục',
        operationId: 'category_find_one',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.category.one },
    })
    @HttpCode(HttpStatus.OK)
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @LocaleParam() locale: SupportedLocale,
    ) {
        return this.categoryService.findOne(id, locale);
    }
}
