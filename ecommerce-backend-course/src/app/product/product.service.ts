import { Injectable } from '@nestjs/common';
import { apiBadRequest, apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import { Product } from '../product/entities/product.entity';
import { Category } from '../category/entities/category.entity';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { ProductOption } from '../product/entities/product-option.entity';
import { ProductOptionValue } from '../product/entities/product-option-value.entity';
import { VariantOptionValue } from '../product/entities/variant-option-value.entity';
import { ProductAttribute } from '../product/entities/product-attribute.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductSearchElkService } from './product-search-elk.service';
import { I18nResolverService } from '../i18n/i18n-resolver.service';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
import { SupabaseService } from '../supabase/supabase.service';
import {
    parseMoney,
    resolveVariantUnitPrice,
} from '../../shared/utils/product-price.util';

@Injectable()
export class ProductService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
        @InjectRepository(ProductVariant)
        private readonly variantRepository: Repository<ProductVariant>,
        @InjectRepository(ProductOption)
        private readonly optionRepository: Repository<ProductOption>,
        @InjectRepository(ProductOptionValue)
        private readonly optionValueRepository: Repository<ProductOptionValue>,
        @InjectRepository(VariantOptionValue)
        private readonly variantOptionValueRepository: Repository<VariantOptionValue>,
        private readonly dataSource: DataSource,
        private readonly productSearchElk: ProductSearchElkService,
        private readonly i18nResolver: I18nResolverService,
        private readonly supabaseService: SupabaseService,
    ) {}

    private resolveProductImageUrls(product: Product): Product {
        if (product.images?.length) {
            product.images = product.images.map((img) => ({
                ...img,
                imageUrl: this.supabaseService.toPublicUrl(img.imageUrl),
            }));
        }
        if (product.variants?.length) {
            product.variants = product.variants.map((variant) => ({
                ...variant,
                imageUrl: variant.imageUrl
                    ? this.supabaseService.toPublicUrl(variant.imageUrl)
                    : variant.imageUrl,
            }));
        }
        return product;
    }

    private async ensureCategoryExists(categoryId: number) {
        const category = await this.categoryRepository.findOne({
            where: { id: categoryId, deletedAt: IsNull() },
        });
        if (!category) {
            apiBadRequest('errors.product.invalidCategory', { categoryId });
        }
    }

    async create(dto: CreateProductDto) {
        await this.ensureCategoryExists(dto.categoryId);

        const saved = await this.dataSource.transaction(async (manager) => {
            const { options, variants, attributes, ...productPayload } = dto;

            const hasVariants = Boolean(dto.hasVariants || variants?.length);
            if (hasVariants && (!options?.length || !variants?.length)) {
                apiBadRequest('errors.product.variantsRequiredOnCreate');
            }

            const entity = manager.create(Product, {
                ...productPayload,
                hasVariants,
            });
            const product = await manager.save(Product, entity);

            if (hasVariants) {
                await this.persistVariantStructure(
                    manager,
                    product.id,
                    options ?? [],
                    variants ?? [],
                );
            }

            if (attributes?.length) {
                await this.replaceProductAttributes(
                    manager,
                    product.id,
                    attributes,
                );
            }

            return product;
        });

        const full = await this.findOne(saved.id);
        void this.productSearchElk.indexProduct(full);
        return full;
    }

    async findOne(id: number, locale?: SupportedLocale) {
        const entity = await this.productRepository.findOne({
            where: { id },
            relations: {
                category: { translations: { locale: true } },
                images: true,
                reviews: true,
                translations: { locale: true },
                attributes: { translations: { locale: true } },
                options: {
                    translations: { locale: true },
                    values: { translations: { locale: true } },
                },
                variants: {
                    optionValues: {
                        optionValue: {
                            option: true,
                        },
                    },
                },
            },
        });
        if (!entity) apiNotFound('errors.product.notFound');
        if (entity.attributes?.length) {
            entity.attributes.sort(
                (a, b) =>
                    (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
                    a.id - b.id,
            );
        }
        this.resolveProductImageUrls(entity);
        if (!locale) return entity;
        return this.i18nResolver.applyProduct(entity, locale);
    }

    /** Chỉ price/stock — dùng cho SSR pricing fresh, không load i18n/media. */
    async findPricing(id: number) {
        const entity = await this.productRepository.findOne({
            where: { id },
            select: {
                id: true,
                price: true,
                compareAtPrice: true,
                stockQuantity: true,
            },
            relations: {
                variants: {
                    optionValues: { optionValue: true },
                },
            },
        });
        if (!entity) apiNotFound('errors.product.notFound');

        const basePrice = parseMoney(entity.price);
        return {
            price: basePrice,
            compareAtPrice:
                entity.compareAtPrice != null
                    ? parseMoney(entity.compareAtPrice)
                    : null,
            stockQuantity: entity.stockQuantity,
            variantPricing: (entity.variants ?? []).map((v) => ({
                id: v.id,
                price: resolveVariantUnitPrice(entity, v),
                compareAtPrice:
                    v.compareAtPrice != null
                        ? parseMoney(v.compareAtPrice)
                        : null,
                stockQuantity: v.stockQuantity,
            })),
        };
    }

    async update(id: number, dto: UpdateProductDto) {
        const exists = await this.productRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.notFound');

        if (dto.categoryId !== undefined) {
            await this.ensureCategoryExists(dto.categoryId);
        }

        await this.dataSource.transaction(async (manager) => {
            const { options, variants, attributes, ...productPayload } = dto;
            const shouldReplaceVariantStructure =
                options !== undefined || variants !== undefined;

            if (shouldReplaceVariantStructure) {
                if (!options?.length || !variants?.length) {
                    apiBadRequest('errors.product.variantUpdateIncomplete');
                }
                await this.cleanupVariantStructure(manager, id);
                await this.persistVariantStructure(
                    manager,
                    id,
                    options,
                    variants,
                );
            }

            const updatePayload: Partial<Product> = {
                ...productPayload,
            };

            if (shouldReplaceVariantStructure) {
                updatePayload.hasVariants = true;
            }

            if (
                updatePayload.hasVariants === false &&
                shouldReplaceVariantStructure
            ) {
                apiBadRequest('errors.product.cannotDisableVariantsWithData');
            }

            await manager.update(Product, id, updatePayload);

            if (attributes !== undefined) {
                await this.replaceProductAttributes(manager, id, attributes);
            }
        });

        const updated = await this.findOne(id);
        void this.productSearchElk.indexProduct(updated);
        return updated;
    }

    async remove(id: number) {
        const exists = await this.productRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.product.notFound');
        await this.productRepository.softDelete(id);
        void this.productSearchElk.removeProductFromIndex(id);
        return { success: true };
    }

    private async cleanupVariantStructure(
        manager: DataSource['manager'],
        productId: number,
    ) {
        const variants = await manager.find(ProductVariant, {
            where: { productId },
            select: ['id'],
        });
        const options = await manager.find(ProductOption, {
            where: { productId },
            select: ['id'],
        });

        const variantIds = variants.map((variant) => variant.id);
        const optionIds = options.map((option) => option.id);

        if (variantIds.length > 0) {
            await manager.delete(VariantOptionValue, {
                variantId: In(variantIds),
            });
            await manager.delete(ProductVariant, { id: In(variantIds) });
        }

        if (optionIds.length > 0) {
            const optionValues = await manager.find(ProductOptionValue, {
                where: { optionId: In(optionIds) },
                select: ['id'],
            });
            const optionValueIds = optionValues.map((item) => item.id);
            if (optionValueIds.length > 0) {
                await manager.delete(VariantOptionValue, {
                    optionValueId: In(optionValueIds),
                });
                await manager.delete(ProductOptionValue, {
                    id: In(optionValueIds),
                });
            }
            await manager.delete(ProductOption, { id: In(optionIds) });
        }
    }

    private async replaceProductAttributes(
        manager: DataSource['manager'],
        productId: number,
        rows: Array<{
            key: string;
            value: string;
            group?: string;
            displayOrder?: number;
            isFilterable?: boolean;
        }>,
    ) {
        await manager.delete(ProductAttribute, { productId });
        for (let i = 0; i < rows.length; i++) {
            const a = rows[i];
            await manager.save(
                ProductAttribute,
                manager.create(ProductAttribute, {
                    productId,
                    key: a.key.trim(),
                    value: a.value.trim(),
                    group: a.group?.trim() ? a.group.trim() : null,
                    displayOrder: a.displayOrder ?? i,
                    isFilterable: a.isFilterable ?? false,
                }),
            );
        }
    }

    private async persistVariantStructure(
        manager: DataSource['manager'],
        productId: number,
        options: Array<{
            name: string;
            type?: string;
            displayOrder?: number;
            values: Array<{
                value: string;
                label: string;
                priceModifier?: number;
                displayOrder?: number;
                metadata?: Record<string, unknown>;
            }>;
        }>,
        variants: Array<{
            sku: string;
            slug?: string;
            price?: number;
            compareAtPrice?: number;
            stockQuantity?: number;
            weight?: number;
            imageUrl?: string;
            isActive?: boolean;
            optionValues: string[];
        }>,
    ) {
        const optionValueLookup = new Map<string, number[]>();

        for (let optionIndex = 0; optionIndex < options.length; optionIndex++) {
            const option = options[optionIndex];
            const optionEntity = manager.create(ProductOption, {
                productId,
                name: option.name,
                type: option.type ?? 'text',
                displayOrder: option.displayOrder ?? optionIndex,
            });
            const savedOption = await manager.save(ProductOption, optionEntity);

            for (
                let valueIndex = 0;
                valueIndex < option.values.length;
                valueIndex++
            ) {
                const value = option.values[valueIndex];
                const savedValue = await manager.save(
                    ProductOptionValue,
                    manager.create(ProductOptionValue, {
                        optionId: savedOption.id,
                        value: value.value,
                        label: value.label,
                        priceModifier: value.priceModifier ?? 0,
                        displayOrder: value.displayOrder ?? valueIndex,
                        metadata: value.metadata ?? null,
                    }),
                );
                const existing = optionValueLookup.get(savedValue.value) ?? [];
                existing.push(savedValue.id);
                optionValueLookup.set(savedValue.value, existing);
            }
        }

        for (const variant of variants) {
            const variantEntity = manager.create(ProductVariant, {
                productId,
                sku: variant.sku,
                slug: variant.slug ?? null,
                price: variant.price ?? null,
                compareAtPrice: variant.compareAtPrice ?? null,
                stockQuantity: variant.stockQuantity ?? 0,
                weight: variant.weight ?? null,
                imageUrl: variant.imageUrl
                    ? this.supabaseService.toStoragePath(variant.imageUrl)
                    : null,
                isActive: variant.isActive ?? true,
            });
            const savedVariant = await manager.save(
                ProductVariant,
                variantEntity,
            );

            for (const optionValueRaw of variant.optionValues) {
                const matchedIds = optionValueLookup.get(optionValueRaw) ?? [];
                if (matchedIds.length === 0) {
                    apiBadRequest('errors.product.variantSkuUnknownOption', {
                        sku: variant.sku,
                        optionValue: optionValueRaw,
                    });
                }
                if (matchedIds.length > 1) {
                    apiBadRequest('errors.product.variantSkuDuplicateOption', {
                        optionValue: optionValueRaw,
                    });
                }
                await manager.save(
                    VariantOptionValue,
                    manager.create(VariantOptionValue, {
                        variantId: savedVariant.id,
                        optionValueId: matchedIds[0],
                    }),
                );
            }
        }
    }
}
