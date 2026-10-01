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
import { apiBadRequest } from '../../shared/helpers/api-i18n';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/enums';
import { I18nService } from './i18n.service';
import { UpsertCategoryTranslationDto } from './dto/upsert-category-translation.dto';
import { UpsertProductTranslationDto } from './dto/upsert-product-translation.dto';
import { UpsertProductTranslationsBulkDto } from './dto/upsert-product-translations-bulk.dto';
import { UpsertProductOptionTranslationDto } from './dto/upsert-product-option-translation.dto';
import { UpsertProductOptionValueTranslationDto } from './dto/upsert-product-option-value-translation.dto';
import { UpsertProductAttributeTranslationDto } from './dto/upsert-product-attribute-translation.dto';
import { LocaleService } from './locale.service';
import { CreateLocaleDto } from './dto/create-locale.dto';
import { UpdateLocaleDto } from './dto/update-locale.dto';

@ApiTags('Đa ngôn ngữ (i18n)')
@Controller('i18n')
export class I18nController {
    constructor(
        private readonly i18nService: I18nService,
        private readonly localeService: LocaleService,
    ) {}

    @Get('locales')
    @ApiOperation({
        summary: 'Danh sách locale được hỗ trợ',
        operationId: 'i18n_list_locales',
    })
    @HttpCode(HttpStatus.OK)
    listLocales() {
        return this.i18nService.getSupportedLocales();
    }

    @Post('locales')
    @ApiOperation({
        summary: 'Tạo locale mới',
        operationId: 'i18n_locale_create',
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN)
    createLocale(@Body() dto: CreateLocaleDto) {
        return this.localeService.createLocale(dto);
    }

    @Put('locales/:id')
    @ApiOperation({
        summary: 'Cập nhật locale',
        operationId: 'i18n_locale_update',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    updateLocale(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateLocaleDto,
    ) {
        return this.localeService.updateLocale(id, dto);
    }

    @Delete('locales/:id')
    @ApiOperation({
        summary: 'Xóa locale',
        operationId: 'i18n_locale_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeLocale(@Param('id', ParseIntPipe) id: number) {
        return this.localeService.removeLocale(id);
    }

    @Get('categories/:categoryId/translations')
    @ApiOperation({
        summary: 'Danh sách bản dịch của danh mục',
        operationId: 'i18n_category_translations_list',
    })
    @HttpCode(HttpStatus.OK)
    listCategoryTranslations(
        @Param('categoryId', ParseIntPipe) categoryId: number,
    ) {
        return this.i18nService.listCategoryTranslations(categoryId);
    }

    @Get('categories/:categoryId/translations/:locale')
    @ApiOperation({
        summary: 'Chi tiết bản dịch danh mục theo locale',
        operationId: 'i18n_category_translation_get',
    })
    @HttpCode(HttpStatus.OK)
    getCategoryTranslation(
        @Param('categoryId', ParseIntPipe) categoryId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.getCategoryTranslation(categoryId, locale);
    }

    @Put('categories/:categoryId/translations/:locale')
    @ApiOperation({
        summary: 'Tạo/cập nhật bản dịch danh mục',
        operationId: 'i18n_category_translation_upsert',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertCategoryTranslation(
        @Param('categoryId', ParseIntPipe) categoryId: number,
        @Param('locale') locale: string,
        @Body() dto: UpsertCategoryTranslationDto,
    ) {
        return this.i18nService.upsertCategoryTranslation(
            categoryId,
            locale,
            dto,
        );
    }

    @Delete('categories/:categoryId/translations/:locale')
    @ApiOperation({
        summary: 'Xóa bản dịch danh mục',
        operationId: 'i18n_category_translation_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeCategoryTranslation(
        @Param('categoryId', ParseIntPipe) categoryId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.removeCategoryTranslation(categoryId, locale);
    }

    @Get('products/translations/batch')
    @ApiOperation({
        summary: 'Lấy bản dịch nhiều sản phẩm theo locale (catalog)',
        operationId: 'i18n_product_translations_batch',
    })
    @HttpCode(HttpStatus.OK)
    getProductTranslationsBatch(
        @Query('ids') ids: string,
        @Query('locale') locale: string,
    ) {
        if (!locale?.trim()) {
            apiBadRequest('errors.common.localeRequired');
        }
        const productIds = (ids ?? '')
            .split(',')
            .map((s) => parseInt(s.trim(), 10))
            .filter((n) => Number.isFinite(n) && n > 0);
        return this.i18nService.getProductTranslationsBatch(productIds, locale);
    }

    @Get('products/:productId/translations')
    @ApiOperation({
        summary: 'Danh sách bản dịch của sản phẩm',
        operationId: 'i18n_product_translations_list',
    })
    @HttpCode(HttpStatus.OK)
    listProductTranslations(
        @Param('productId', ParseIntPipe) productId: number,
    ) {
        return this.i18nService.listProductTranslations(productId);
    }

    @Get('products/:productId/translations/:locale')
    @ApiOperation({
        summary: 'Chi tiết bản dịch sản phẩm theo locale',
        operationId: 'i18n_product_translation_get',
    })
    @HttpCode(HttpStatus.OK)
    getProductTranslation(
        @Param('productId', ParseIntPipe) productId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.getProductTranslation(productId, locale);
    }

    @Put('products/:productId/translations')
    @ApiOperation({
        summary: 'Tạo/cập nhật nhiều bản dịch sản phẩm cùng lúc',
        operationId: 'i18n_product_translations_upsert_bulk',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertProductTranslationsBulk(
        @Param('productId', ParseIntPipe) productId: number,
        @Body() dto: UpsertProductTranslationsBulkDto,
    ) {
        return this.i18nService.upsertProductTranslationsBulk(
            productId,
            dto.items,
        );
    }

    @Put('products/:productId/translations/:locale')
    @ApiOperation({
        summary: 'Tạo/cập nhật bản dịch sản phẩm',
        operationId: 'i18n_product_translation_upsert',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertProductTranslation(
        @Param('productId', ParseIntPipe) productId: number,
        @Param('locale') locale: string,
        @Body() dto: UpsertProductTranslationDto,
    ) {
        return this.i18nService.upsertProductTranslation(
            productId,
            locale,
            dto,
        );
    }

    @Delete('products/:productId/translations/:locale')
    @ApiOperation({
        summary: 'Xóa bản dịch sản phẩm',
        operationId: 'i18n_product_translation_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeProductTranslation(
        @Param('productId', ParseIntPipe) productId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.removeProductTranslation(productId, locale);
    }

    @Get('product-options/:optionId/translations')
    @ApiOperation({
        summary: 'Danh sách bản dịch của product option',
        operationId: 'i18n_product_option_translations_list',
    })
    @HttpCode(HttpStatus.OK)
    listProductOptionTranslations(
        @Param('optionId', ParseIntPipe) optionId: number,
    ) {
        return this.i18nService.listProductOptionTranslations(optionId);
    }

    @Put('product-options/:optionId/translations/:locale')
    @ApiOperation({
        summary: 'Tạo/cập nhật bản dịch product option',
        operationId: 'i18n_product_option_translation_upsert',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertProductOptionTranslation(
        @Param('optionId', ParseIntPipe) optionId: number,
        @Param('locale') locale: string,
        @Body() dto: UpsertProductOptionTranslationDto,
    ) {
        return this.i18nService.upsertProductOptionTranslation(
            optionId,
            locale,
            dto,
        );
    }

    @Delete('product-options/:optionId/translations/:locale')
    @ApiOperation({
        summary: 'Xóa bản dịch product option',
        operationId: 'i18n_product_option_translation_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeProductOptionTranslation(
        @Param('optionId', ParseIntPipe) optionId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.removeProductOptionTranslation(
            optionId,
            locale,
        );
    }

    @Get('product-option-values/:optionValueId/translations')
    @ApiOperation({
        summary: 'Danh sách bản dịch của product option value',
        operationId: 'i18n_product_option_value_translations_list',
    })
    @HttpCode(HttpStatus.OK)
    listProductOptionValueTranslations(
        @Param('optionValueId', ParseIntPipe) optionValueId: number,
    ) {
        return this.i18nService.listProductOptionValueTranslations(
            optionValueId,
        );
    }

    @Put('product-option-values/:optionValueId/translations/:locale')
    @ApiOperation({
        summary: 'Tạo/cập nhật bản dịch product option value',
        operationId: 'i18n_product_option_value_translation_upsert',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertProductOptionValueTranslation(
        @Param('optionValueId', ParseIntPipe) optionValueId: number,
        @Param('locale') locale: string,
        @Body() dto: UpsertProductOptionValueTranslationDto,
    ) {
        return this.i18nService.upsertProductOptionValueTranslation(
            optionValueId,
            locale,
            dto,
        );
    }

    @Delete('product-option-values/:optionValueId/translations/:locale')
    @ApiOperation({
        summary: 'Xóa bản dịch product option value',
        operationId: 'i18n_product_option_value_translation_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeProductOptionValueTranslation(
        @Param('optionValueId', ParseIntPipe) optionValueId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.removeProductOptionValueTranslation(
            optionValueId,
            locale,
        );
    }

    @Get('product-attributes/:attributeId/translations')
    @ApiOperation({
        summary: 'Danh sách bản dịch của product attribute',
        operationId: 'i18n_product_attribute_translations_list',
    })
    @HttpCode(HttpStatus.OK)
    listProductAttributeTranslations(
        @Param('attributeId', ParseIntPipe) attributeId: number,
    ) {
        return this.i18nService.listProductAttributeTranslations(attributeId);
    }

    @Put('product-attributes/:attributeId/translations/:locale')
    @ApiOperation({
        summary: 'Tạo/cập nhật bản dịch product attribute',
        operationId: 'i18n_product_attribute_translation_upsert',
    })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    upsertProductAttributeTranslation(
        @Param('attributeId', ParseIntPipe) attributeId: number,
        @Param('locale') locale: string,
        @Body() dto: UpsertProductAttributeTranslationDto,
    ) {
        return this.i18nService.upsertProductAttributeTranslation(
            attributeId,
            locale,
            dto,
        );
    }

    @Delete('product-attributes/:attributeId/translations/:locale')
    @ApiOperation({
        summary: 'Xóa bản dịch product attribute',
        operationId: 'i18n_product_attribute_translation_remove',
    })
    @ApiOkResponse({ schema: { example: { success: true } } })
    @HttpCode(HttpStatus.OK)
    @RequireRoles(UserRole.ADMIN)
    removeProductAttributeTranslation(
        @Param('attributeId', ParseIntPipe) attributeId: number,
        @Param('locale') locale: string,
    ) {
        return this.i18nService.removeProductAttributeTranslation(
            attributeId,
            locale,
        );
    }
}
