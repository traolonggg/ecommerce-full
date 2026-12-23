import { Controller, Get, Post, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { SearchProductDto, SuggestProductDto } from './dto/search-product.dto';
import { ProductSearchElkService } from './product-search-elk.service';
import { LocaleParam } from '../../core/decorators/locale.decorator';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
@ApiTags('Sản phẩm — Elasticsearch (ELK)')
@Controller('elk-product')
export class ProductElkController {
    constructor(private readonly elkService: ProductSearchElkService) {}

    @Get('search')
    @ApiOperation({
        summary: 'Tìm kiếm sản phẩm qua Elasticsearch',
        operationId: 'elk_product_search',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi (tương tự DB search)',
        schema: { example: ResEx.product.search },
    })
    @HttpCode(HttpStatus.OK)
    async search(
        @Query() searchDto: SearchProductDto,
        @LocaleParam() locale: SupportedLocale,
    ) {
        return this.elkService.searchProducts(searchDto.query, {
            page: searchDto.page,
            limit: searchDto.limit,
            categoryId: searchDto.categoryId,
            minPrice: searchDto.minPrice,
            maxPrice: searchDto.maxPrice,
            isActive: searchDto.isActive,
            sortBy: searchDto.sortBy,
            locale,
        });
    }

    @Get('suggest')
    @ApiOperation({
        summary: 'Gợi ý từ khóa (Elasticsearch)',
        operationId: 'elk_product_suggest',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.product.suggest },
    })
    @HttpCode(HttpStatus.OK)
    async suggest(
        @Query() suggestDto: SuggestProductDto,
        @LocaleParam() locale: SupportedLocale,
    ) {
        return this.elkService.suggest(
            suggestDto.query,
            suggestDto.size,
            locale,
        );
    }

    @Post('reindex')
    @ApiOperation({
        summary: 'Re-index tất cả sản phẩm vào Elasticsearch (Admin only)',
        operationId: 'elk_product_reindex',
    })
    @HttpCode(HttpStatus.OK)
    async reindex() {
        return this.elkService.indexAllProducts();
    }
}