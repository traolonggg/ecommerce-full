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
import {
    ApiOkResponse,
    ApiOperation,
    ApiQuery,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { RequireRoles } from 'src/core/decorators/roles-with-guard.decorator';
import { UserRole } from 'src/shared/types/enums';
import { ProductSearchService } from './product-search.service';
import {
    SearchProductDto,
    SuggestProductDto,
    SortBy,
} from './dto/search-product.dto';
import { LocaleParam } from '../../core/decorators/locale.decorator';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
import { ProductPricingDto } from './dto/product-pricing.dto';

@ApiTags('Sản phẩm — DB / tìm kiếm nội bộ')
@Controller('product')
export class ProductController {
    constructor(
        private readonly productService: ProductService,
        private readonly productSearchService: ProductSearchService,
    ) {}

    @Post()
    @ApiOperation({
        summary: 'Tạo sản phẩm',
        operationId: 'product_create',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    create(@Body() dto: CreateProductDto) {
        return this.productService.create(dto);
    }

    @Put(':id')
    @ApiOperation({
        summary: 'Cập nhật sản phẩm',
        operationId: 'product_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.one },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateProductDto,
    ) {
        return this.productService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Xóa sản phẩm',
        operationId: 'product_remove',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: { success: true } },
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.productService.remove(id);
    }

    @Get('featured')
    @ApiOperation({
        summary: 'Sản phẩm nổi bật (featured)',
        operationId: 'product_featured',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi (search / advancedSearch)',
        schema: { example: ResEx.product.search },
    })
    @HttpCode(HttpStatus.OK)
    async getFeaturedProducts(@Query('limit') limit?: string) {
        const limitNum = Math.min(
            Math.max(parseInt(limit || '2', 10) || 2, 1),
            10,
        );
        const result = await this.productSearchService.advancedSearch({
            featured: true,
            limit: limitNum,
            page: 1,
        });
        if (result.products.length === 0) {
            return this.productSearchService.searchProducts('', {
                limit: limitNum,
                page: 1,
                sortBy: SortBy.CREATED_DESC,
            });
        }
        return result;
    }

    @Get('landing')
    @ApiOperation({
        summary: 'Sản phẩm cho trang landing',
        operationId: 'product_landing',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.search },
    })
    @HttpCode(HttpStatus.OK)
    async getLandingProducts(@Query('limit') limit?: string) {
        const limitNum = Math.min(
            Math.max(parseInt(limit || '8', 10) || 8, 1),
            20,
        );
        return this.productSearchService.searchProducts('', {
            limit: limitNum,
            page: 1,
            sortBy: SortBy.CREATED_DESC,
        });
    }

    @Get('search')
    @ApiOperation({
        summary: 'Tìm kiếm sản phẩm (PostgreSQL / service nội bộ)',
        operationId: 'product_search_db',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.search },
    })
    @HttpCode(HttpStatus.OK)
    async search(@Query() searchDto: SearchProductDto) {
        return this.productSearchService.searchProducts(searchDto.query, {
            page: searchDto.page,
            limit: searchDto.limit,
            categoryId: searchDto.categoryId,
            minPrice: searchDto.minPrice,
            maxPrice: searchDto.maxPrice,
            isActive: searchDto.isActive,
            sortBy: searchDto.sortBy,
        });
    }

    @Get('suggest')
    @ApiOperation({
        summary: 'Gợi ý từ khóa tìm kiếm (DB)',
        operationId: 'product_suggest_db',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.suggest },
    })
    @HttpCode(HttpStatus.OK)
    async suggest(@Query() suggestDto: SuggestProductDto) {
        return this.productSearchService.suggest(
            suggestDto.query,
            suggestDto.size,
        );
    }

    @Get(':id/pricing')
    @ApiOperation({
        summary: 'Giá và tồn kho sản phẩm (nhẹ, không i18n đầy đủ)',
        operationId: 'product_find_pricing',
    })
    @ApiOkResponse({
        description: 'Price / stock / variant pricing',
        type: ProductPricingDto,
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN, UserRole.CUSTOMER, UserRole.UNREGISTERED)
    findPricing(@Param('id', ParseIntPipe) id: number) {
        return this.productService.findPricing(id);
    }

    @Get(':id')
    @ApiQuery({
        name: 'locale',
        required: false,
        description:
            'Mã locale active (bảng locales). Mặc định: query/cookie NEXT_LOCALE hoặc locale mặc định.',
    })
    @ApiOperation({
        summary: 'Chi tiết sản phẩm theo id',
        operationId: 'product_find_one',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.one },
    })
    @HttpCode(HttpStatus.OK)
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @LocaleParam() locale: SupportedLocale,
    ) {
        return this.productService.findOne(id, locale);
    }
}
