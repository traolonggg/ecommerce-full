import { Injectable } from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { DEFAULT_LOCALE } from '../../shared/constants/i18n.constants';
import { Category } from '../category/entities/category.entity';
import { Product } from '../product/entities/product.entity';
import { ProductOption } from '../product/entities/product-option.entity';
import { ProductOptionValue } from '../product/entities/product-option-value.entity';
import { ProductAttribute } from '../product/entities/product-attribute.entity';
import { CategoryTranslation } from '../category/entities/category-translation.entity';
import { ProductTranslation } from '../product/entities/product-translation.entity';
import { ProductOptionTranslation } from '../product/entities/product-option-translation.entity';
import { ProductOptionValueTranslation } from '../product/entities/product-option-value-translation.entity';
import { ProductAttributeTranslation } from '../product/entities/product-attribute-translation.entity';
import { UpsertCategoryTranslationDto } from './dto/upsert-category-translation.dto';
import { UpsertProductTranslationDto } from './dto/upsert-product-translation.dto';
import { ProductTranslationBulkItemDto } from './dto/upsert-product-translations-bulk.dto';
import { UpsertProductOptionTranslationDto } from './dto/upsert-product-option-translation.dto';
import { UpsertProductOptionValueTranslationDto } from './dto/upsert-product-option-value-translation.dto';
import { UpsertProductAttributeTranslationDto } from './dto/upsert-product-attribute-translation.dto';
import { LocaleService } from './locale.service';
import { mapTranslationsWithLocaleCode } from './i18n-translation.mapper';

const WITH_LOCALE = { locale: true } as const;

@Injectable()
export class I18nService {
    constructor(
        @InjectRepository(CategoryTranslation)
        private readonly categoryTranslationRepo: Repository<CategoryTranslation>,
        @InjectRepository(ProductTranslation)
        private readonly productTranslationRepo: Repository<ProductTranslation>,
        @InjectRepository(ProductOptionTranslation)
        private readonly optionTranslationRepo: Repository<ProductOptionTranslation>,
        @InjectRepository(ProductOptionValueTranslation)
        private readonly optionValueTranslationRepo: Repository<ProductOptionValueTranslation>,
        @InjectRepository(ProductAttributeTranslation)
        private readonly attributeTranslationRepo: Repository<ProductAttributeTranslation>,
        @InjectRepository(Category)
        private readonly categoryRepo: Repository<Category>,
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
        @InjectRepository(ProductOption)
        private readonly optionRepo: Repository<ProductOption>,
        @InjectRepository(ProductOptionValue)
        private readonly optionValueRepo: Repository<ProductOptionValue>,
        @InjectRepository(ProductAttribute)
        private readonly attributeRepo: Repository<ProductAttribute>,
        private readonly localeService: LocaleService,
        private readonly dataSource: DataSource,
    ) {}

    getSupportedLocales() {
        return this.localeService.listForApi();
    }

    // --- Category ---

    async listCategoryTranslations(categoryId: number) {
        await this.ensureCategoryExists(categoryId);
        const rows = await this.categoryTranslationRepo.find({
            where: { categoryId },
            relations: WITH_LOCALE,
            order: { locale: { code: 'ASC' } },
        });
        return this.mapRows(rows);
    }

    async getCategoryTranslation(categoryId: number, localeCode: string) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureCategoryExists(categoryId);
        const row = await this.categoryTranslationRepo.findOne({
            where: { categoryId, localeId: locale.id },
            relations: WITH_LOCALE,
        });
        if (!row) {
            apiNotFound('errors.category.translationNotFound', {
                categoryId,
                locale: locale.code,
            });
        }
        return this.mapRow(row);
    }

    async upsertCategoryTranslation(
        categoryId: number,
        localeCode: string,
        dto: UpsertCategoryTranslationDto,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureCategoryExists(categoryId);

        let row = await this.categoryTranslationRepo.findOne({
            where: { categoryId, localeId: locale.id },
        });
        if (row) {
            row.name = dto.name;
            row.description = dto.description ?? null;
        } else {
            row = this.categoryTranslationRepo.create({
                categoryId,
                localeId: locale.id,
                name: dto.name,
                description: dto.description ?? null,
            });
        }
        const saved = await this.categoryTranslationRepo.save(row);
        await this.touchProductsByCategory(categoryId);
        return this.mapRow(
            await this.categoryTranslationRepo.findOne({
                where: { id: saved.id },
                relations: WITH_LOCALE,
            }),
        );
    }

    async removeCategoryTranslation(categoryId: number, localeCode: string) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureCategoryExists(categoryId);
        const result = await this.categoryTranslationRepo.delete({
            categoryId,
            localeId: locale.id,
        });
        if (!result.affected) {
            apiNotFound('errors.category.translationNotFound', {
                categoryId,
                locale: locale.code,
            });
        }
        await this.touchProductsByCategory(categoryId);
        return { success: true };
    }

    // --- Product ---

    async getProductTranslationsBatch(
        productIds: number[],
        localeCode: string,
    ) {
        const locale = this.localeService.resolveByCode(localeCode);
        if (
            locale.isDefault ||
            locale.code === DEFAULT_LOCALE ||
            productIds.length === 0
        ) {
            return [];
        }
        const uniqueIds = [...new Set(productIds.filter((id) => id > 0))];
        const rows = await this.productTranslationRepo.find({
            where: { productId: In(uniqueIds), localeId: locale.id },
            relations: WITH_LOCALE,
        });
        return this.mapRows(rows);
    }

    async listProductTranslations(productId: number) {
        await this.ensureProductExists(productId);
        const rows = await this.productTranslationRepo.find({
            where: { productId },
            relations: WITH_LOCALE,
            order: { locale: { code: 'ASC' } },
        });
        return this.mapRows(rows);
    }

    async getProductTranslation(productId: number, localeCode: string) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureProductExists(productId);
        const row = await this.productTranslationRepo.findOne({
            where: { productId, localeId: locale.id },
            relations: WITH_LOCALE,
        });
        if (!row) {
            apiNotFound('errors.catalog.productTranslationNotFound', {
                productId,
                locale: locale.code,
            });
        }
        return this.mapRow(row);
    }

    async upsertProductTranslation(
        productId: number,
        localeCode: string,
        dto: UpsertProductTranslationDto,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureProductExists(productId);

        let row = await this.productTranslationRepo.findOne({
            where: { productId, localeId: locale.id },
        });
        if (row) {
            row.name = dto.name;
            row.shortDescription = dto.shortDescription ?? null;
            row.description = dto.description ?? null;
        } else {
            row = this.productTranslationRepo.create({
                productId,
                localeId: locale.id,
                name: dto.name,
                shortDescription: dto.shortDescription ?? null,
                description: dto.description ?? null,
            });
        }
        const saved = await this.productTranslationRepo.save(row);
        await this.touchProductsByIds([productId]);
        return this.mapRow(
            await this.productTranslationRepo.findOne({
                where: { id: saved.id },
                relations: WITH_LOCALE,
            }),
        );
    }

    async upsertProductTranslationsBulk(
        productId: number,
        items: ProductTranslationBulkItemDto[],
    ) {
        await this.ensureProductExists(productId);
        const saved = [];
        for (const item of items) {
            const { locale, ...dto } = item;
            saved.push(
                await this.upsertProductTranslation(productId, locale, dto),
            );
        }
        return saved;
    }

    async removeProductTranslation(productId: number, localeCode: string) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureProductExists(productId);
        const result = await this.productTranslationRepo.delete({
            productId,
            localeId: locale.id,
        });
        if (!result.affected) {
            apiNotFound('errors.catalog.productTranslationNotFound', {
                productId,
                locale: locale.code,
            });
        }
        await this.touchProductsByIds([productId]);
        return { success: true };
    }

    // --- Product option ---

    async listProductOptionTranslations(optionId: number) {
        await this.ensureOptionExists(optionId);
        const rows = await this.optionTranslationRepo.find({
            where: { optionId },
            relations: WITH_LOCALE,
            order: { locale: { code: 'ASC' } },
        });
        return this.mapRows(rows);
    }

    async upsertProductOptionTranslation(
        optionId: number,
        localeCode: string,
        dto: UpsertProductOptionTranslationDto,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureOptionExists(optionId);

        let row = await this.optionTranslationRepo.findOne({
            where: { optionId, localeId: locale.id },
        });
        if (row) {
            row.name = dto.name;
        } else {
            row = this.optionTranslationRepo.create({
                optionId,
                localeId: locale.id,
                name: dto.name,
            });
        }
        const saved = await this.optionTranslationRepo.save(row);
        return this.mapRow(
            await this.optionTranslationRepo.findOne({
                where: { id: saved.id },
                relations: WITH_LOCALE,
            }),
        );
    }

    async removeProductOptionTranslation(optionId: number, localeCode: string) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureOptionExists(optionId);
        const result = await this.optionTranslationRepo.delete({
            optionId,
            localeId: locale.id,
        });
        if (!result.affected) {
            apiNotFound('errors.catalog.optionTranslationNotFound', {
                optionId,
                locale: locale.code,
            });
        }
        return { success: true };
    }

    // --- Product option value ---

    async listProductOptionValueTranslations(optionValueId: number) {
        await this.ensureOptionValueExists(optionValueId);
        const rows = await this.optionValueTranslationRepo.find({
            where: { optionValueId },
            relations: WITH_LOCALE,
            order: { locale: { code: 'ASC' } },
        });
        return this.mapRows(rows);
    }

    async upsertProductOptionValueTranslation(
        optionValueId: number,
        localeCode: string,
        dto: UpsertProductOptionValueTranslationDto,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureOptionValueExists(optionValueId);

        let row = await this.optionValueTranslationRepo.findOne({
            where: { optionValueId, localeId: locale.id },
        });
        if (row) {
            row.label = dto.label;
        } else {
            row = this.optionValueTranslationRepo.create({
                optionValueId,
                localeId: locale.id,
                label: dto.label,
            });
        }
        const saved = await this.optionValueTranslationRepo.save(row);
        return this.mapRow(
            await this.optionValueTranslationRepo.findOne({
                where: { id: saved.id },
                relations: WITH_LOCALE,
            }),
        );
    }

    async removeProductOptionValueTranslation(
        optionValueId: number,
        localeCode: string,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureOptionValueExists(optionValueId);
        const result = await this.optionValueTranslationRepo.delete({
            optionValueId,
            localeId: locale.id,
        });
        if (!result.affected) {
            apiNotFound('errors.catalog.optionValueTranslationNotFound', {
                optionValueId,
                locale: locale.code,
            });
        }
        return { success: true };
    }

    // --- Product attribute ---

    async listProductAttributeTranslations(attributeId: number) {
        await this.ensureAttributeExists(attributeId);
        const rows = await this.attributeTranslationRepo.find({
            where: { attributeId },
            relations: WITH_LOCALE,
            order: { locale: { code: 'ASC' } },
        });
        return this.mapRows(rows);
    }

    async upsertProductAttributeTranslation(
        attributeId: number,
        localeCode: string,
        dto: UpsertProductAttributeTranslationDto,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureAttributeExists(attributeId);

        let row = await this.attributeTranslationRepo.findOne({
            where: { attributeId, localeId: locale.id },
        });
        if (row) {
            row.key = dto.key;
            row.value = dto.value;
            row.group = dto.group ?? null;
        } else {
            row = this.attributeTranslationRepo.create({
                attributeId,
                localeId: locale.id,
                key: dto.key,
                value: dto.value,
                group: dto.group ?? null,
            });
        }
        const saved = await this.attributeTranslationRepo.save(row);
        return this.mapRow(
            await this.attributeTranslationRepo.findOne({
                where: { id: saved.id },
                relations: WITH_LOCALE,
            }),
        );
    }

    async removeProductAttributeTranslation(
        attributeId: number,
        localeCode: string,
    ) {
        const locale = this.localeService.resolveTranslatableByCode(localeCode);
        await this.ensureAttributeExists(attributeId);
        const result = await this.attributeTranslationRepo.delete({
            attributeId,
            localeId: locale.id,
        });
        if (!result.affected) {
            apiNotFound('errors.catalog.attributeTranslationNotFound', {
                attributeId,
                locale: locale.code,
            });
        }
        return { success: true };
    }

    private mapRow<T extends { localeId: number; locale?: { code: string } }>(
        row: T | null | undefined,
    ) {
        if (!row) return row;
        return mapTranslationsWithLocaleCode([row], (id) =>
            this.localeService.getCodeById(id),
        )[0];
    }

    private mapRows<T extends { localeId: number; locale?: { code: string } }>(
        rows: T[],
    ) {
        return mapTranslationsWithLocaleCode(rows, (id) =>
            this.localeService.getCodeById(id),
        );
    }

    private async touchProductsByIds(productIds: number[]): Promise<void> {
        const ids = [...new Set(productIds.filter((id) => id > 0))];
        if (ids.length === 0) return;
        await this.dataSource.query(
            `
            UPDATE products
            SET updated_at = NOW()
            WHERE id = ANY($1::int[])
              AND deleted_at IS NULL
        `,
            [ids],
        );
    }

    private async touchProductsByCategory(categoryId: number): Promise<void> {
        await this.dataSource.query(
            `
            UPDATE products
            SET updated_at = NOW()
            WHERE category_id = $1
              AND deleted_at IS NULL
        `,
            [categoryId],
        );
    }

    private async ensureCategoryExists(id: number) {
        const exists = await this.categoryRepo.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.category.notFound');
    }

    private async ensureProductExists(id: number) {
        const exists = await this.productRepo.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.notFound');
    }

    private async ensureOptionExists(id: number) {
        const exists = await this.optionRepo.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.optionNotFound');
    }

    private async ensureOptionValueExists(id: number) {
        const exists = await this.optionValueRepo.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.optionValueNotFound');
    }

    private async ensureAttributeExists(id: number) {
        const exists = await this.attributeRepo.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.attributeNotFound');
    }
}
