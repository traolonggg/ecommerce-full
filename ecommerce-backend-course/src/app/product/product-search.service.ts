import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Product } from '../product/entities/product.entity';
import {
    resolveProductListingPrice,
    resolveVariantUnitPrice,
} from '../../shared/utils/product-price.util';
import { SortBy } from './dto/search-product.dto';
import { SupabaseService } from '../supabase/supabase.service';

export interface ProductSearchBody {
    id: number;
    name: string;
    slug: string;
    shortDescription: string;
    description: string;
    price: number;
    compareAtPrice: number;
    stockQuantity: number;
    sku: string;
    isActive: boolean;
    isFeatured: boolean;
    categoryId: number;
    categoryName: string;
    ratingAverage: number;
    reviewCount: number;
    imageUrl: string;
    hasVariants: boolean;
    variants?: Array<{
        id: number;
        sku: string;
        price: number | null;
        compareAtPrice: number | null;
        stockQuantity: number;
        isActive: boolean;
        optionValues: Array<{
            option: string;
            value: string;
            rawValue: string;
        }>;
    }>;
    options?: Array<{
        id: number;
        name: string;
        type: string;
        displayOrder: number;
        values: Array<{
            id: number;
            value: string;
            label: string;
            priceModifier: number | null;
            displayOrder: number;
            metadata: Record<string, unknown> | null;
        }>;
    }>;
}

export interface SearchResult {
    products: ProductSearchBody[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

@Injectable()
export class ProductSearchService {
    private readonly logger = new Logger(ProductSearchService.name);

    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        private readonly supabaseService: SupabaseService,
    ) {}

    async searchProducts(
        query: string,
        options: {
            page?: number;
            limit?: number;
            categoryId?: number;
            minPrice?: number;
            maxPrice?: number;
            isActive?: boolean;
            sortBy?: SortBy;
        } = {},
    ): Promise<SearchResult> {
        const {
            page = 1,
            limit = 20,
            categoryId,
            minPrice,
            maxPrice,
            isActive = true,
            sortBy = SortBy.RELEVANCE,
        } = options;

        const offset = (page - 1) * limit;

        // Build query builder
        const queryBuilder = this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.images', 'images')
            .leftJoinAndSelect('product.options', 'pOptions')
            .leftJoinAndSelect('pOptions.values', 'pOptionVals')
            .leftJoinAndSelect('product.variants', 'variants')
            .leftJoinAndSelect('variants.optionValues', 'variantOptionValues')
            .leftJoinAndSelect('variantOptionValues.optionValue', 'optionValue')
            .leftJoinAndSelect('optionValue.option', 'option');

        // Search conditions
        if (query && query.trim()) {
            const searchTerm = `%${query.trim().toLowerCase()}%`;

            queryBuilder.andWhere(
                '(LOWER(product.name) LIKE :searchTerm OR ' +
                    'LOWER(product.shortDescription) LIKE :searchTerm OR ' +
                    'LOWER(product.description) LIKE :searchTerm OR ' +
                    'LOWER(product.sku) LIKE :searchTerm OR ' +
                    'LOWER(category.name) LIKE :searchTerm)',
                { searchTerm },
            );
        }

        // Filters
        if (isActive !== undefined) {
            queryBuilder.andWhere('product.isActive = :isActive', { isActive });
        }

        if (categoryId) {
            queryBuilder.andWhere('product.categoryId = :categoryId', {
                categoryId,
            });
        }

        if (minPrice !== undefined) {
            queryBuilder.andWhere('product.price >= :minPrice', { minPrice });
        }

        if (maxPrice !== undefined) {
            queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice });
        }

        // Soft delete filter
        queryBuilder.andWhere('product.deletedAt IS NULL');

        // Sorting
        this.applySorting(queryBuilder, sortBy, query);

        // Get total count
        const total = await queryBuilder.getCount();

        // Apply pagination
        queryBuilder.skip(offset).take(limit);

        // Execute query
        const products = await queryBuilder.getMany();

        // Transform to search result format
        const searchResults = this.transformToSearchBody(products);

        return {
            products: searchResults,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    private applySorting(
        queryBuilder: SelectQueryBuilder<Product>,
        sortBy: SortBy,
        query?: string,
    ): void {
        switch (sortBy) {
            case SortBy.PRICE_ASC:
                queryBuilder.orderBy('product.price', 'ASC');
                break;
            case SortBy.PRICE_DESC:
                queryBuilder.orderBy('product.price', 'DESC');
                break;
            case SortBy.RATING_DESC:
                queryBuilder.orderBy('product.ratingAverage', 'DESC');
                break;
            case SortBy.NAME_ASC:
                queryBuilder.orderBy('product.name', 'ASC');
                break;
            case SortBy.NAME_DESC:
                queryBuilder.orderBy('product.name', 'DESC');
                break;
            case SortBy.CREATED_DESC:
                queryBuilder.orderBy('product.createdAt', 'DESC');
                break;
            case SortBy.RELEVANCE:
            default:
                if (query && query.trim()) {
                    // Relevance sorting based on exact matches
                    queryBuilder
                        .addSelect(
                            `CASE
                                WHEN LOWER(product.name) = LOWER(:exactQuery) THEN 1
                                WHEN LOWER(product.name) LIKE :startQuery THEN 2
                                WHEN LOWER(product.sku) = LOWER(:exactQuery) THEN 3
                                WHEN LOWER(category.name) = LOWER(:exactQuery) THEN 4
                                WHEN LOWER(product.shortDescription) LIKE :startQuery THEN 5
                                ELSE 6
                            END`,
                            'relevance_score',
                        )
                        .setParameter('exactQuery', query.trim().toLowerCase())
                        .setParameter(
                            'startQuery',
                            `${query.trim().toLowerCase()}%`,
                        )
                        .orderBy('relevance_score', 'ASC')
                        .addOrderBy('product.name', 'ASC');
                } else {
                    queryBuilder.orderBy('product.createdAt', 'DESC');
                }
                break;
        }
    }

    private getProductImageUrl(product: Product): string {
        if (!product.images || product.images.length === 0) {
            return this.supabaseService.getDefaultImageUrl();
        }

        const primaryImage = product.images.find((img) => img.isPrimary);
        const imagePath = primaryImage
            ? primaryImage.imageUrl
            : product.images[0].imageUrl;

        return this.supabaseService.toPublicUrl(imagePath);
    }

    private transformToSearchBody(products: Product[]): ProductSearchBody[] {
        return products.map((product) => {
            const variantStock = (product.variants || []).reduce(
                (acc, item) => acc + (item.isActive ? item.stockQuantity : 0),
                0,
            );

            return {
                id: product.id,
                name: product.name,
                slug: product.slug,
                shortDescription: product.shortDescription || '',
                description: product.description || '',
                price: resolveProductListingPrice(product),
                compareAtPrice: product.compareAtPrice
                    ? Number(product.compareAtPrice)
                    : null,
                stockQuantity: product.hasVariants
                    ? variantStock
                    : product.stockQuantity,
                sku: product.sku,
                isActive: product.isActive,
                isFeatured: product.isFeatured,
                categoryId: product.categoryId,
                categoryName: product.category?.name || '',
                ratingAverage: Number(product.ratingAverage),
                reviewCount: product.reviewCount,
                imageUrl: this.getProductImageUrl(product),
                hasVariants: product.hasVariants,
                variants: (product.variants || []).map((variant) => ({
                    id: variant.id,
                    sku: variant.sku,
                    price: resolveVariantUnitPrice(product, variant),
                    compareAtPrice:
                        variant.compareAtPrice != null
                            ? Number(variant.compareAtPrice)
                            : null,
                    stockQuantity: variant.stockQuantity,
                    isActive: variant.isActive,
                    optionValues: (variant.optionValues || []).map((item) => ({
                        option: item.optionValue?.option?.name || '',
                        value: item.optionValue?.label || '',
                        rawValue: item.optionValue?.value || '',
                    })),
                })),
                options: (product.options || [])
                    .slice()
                    .sort(
                        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
                    )
                    .map((opt) => ({
                        id: opt.id,
                        name: opt.name,
                        type: opt.type,
                        displayOrder: opt.displayOrder,
                        values: (opt.values || [])
                            .slice()
                            .sort(
                                (a, b) =>
                                    (a.displayOrder ?? 0) -
                                    (b.displayOrder ?? 0),
                            )
                            .map((v) => ({
                                id: v.id,
                                value: v.value,
                                label: v.label,
                                priceModifier:
                                    v.priceModifier != null
                                        ? Number(v.priceModifier)
                                        : null,
                                displayOrder: v.displayOrder,
                                metadata: v.metadata ?? null,
                            })),
                    })),
            };
        });
    }

    async suggest(
        query: string,
        size: number = 5,
    ): Promise<Array<{ name: string; slug: string }>> {
        try {
            if (!query || !query.trim()) {
                return [];
            }

            const searchTerm = `${query.trim().toLowerCase()}%`;

            const suggestions = await this.productRepository
                .createQueryBuilder('product')
                .select(['product.name', 'product.slug'])
                .where('product.isActive = :isActive', { isActive: true })
                .andWhere('product.deletedAt IS NULL')
                .andWhere('LOWER(product.name) LIKE :searchTerm', {
                    searchTerm,
                })
                .orderBy('LENGTH(product.name)', 'ASC') // Shorter names first
                .addOrderBy('product.name', 'ASC')
                .limit(size)
                .getMany();

            return suggestions.map((product) => ({
                name: product.name,
                slug: product.slug,
            }));
        } catch (error) {
            this.logger.error(`Suggest error: ${error.message}`);
            return [];
        }
    }

    // Advanced search with more specific filters
    async advancedSearch(filters: {
        query?: string;
        categoryIds?: number[];
        priceRange?: { min?: number; max?: number };
        inStock?: boolean;
        featured?: boolean;
        tags?: string[];
        sortBy?: SortBy;
        page?: number;
        limit?: number;
    }): Promise<SearchResult> {
        const {
            query,
            categoryIds,
            priceRange,
            inStock,
            featured,
            sortBy = SortBy.RELEVANCE,
            page = 1,
            limit = 20,
        } = filters;

        const offset = (page - 1) * limit;
        const queryBuilder = this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.images', 'images')
            .leftJoinAndSelect('product.options', 'pOptions')
            .leftJoinAndSelect('pOptions.values', 'pOptionVals')
            .leftJoinAndSelect('product.variants', 'variants')
            .leftJoinAndSelect('variants.optionValues', 'variantOptionValues')
            .leftJoinAndSelect('variantOptionValues.optionValue', 'optionValue')
            .leftJoinAndSelect('optionValue.option', 'option');

        // Text search
        if (query && query.trim()) {
            const searchTerm = `%${query.trim().toLowerCase()}%`;
            queryBuilder.andWhere(
                '(LOWER(product.name) LIKE :searchTerm OR ' +
                    'LOWER(product.description) LIKE :searchTerm OR ' +
                    'LOWER(product.sku) LIKE :searchTerm)',
                { searchTerm },
            );
        }

        // Category filter
        if (categoryIds && categoryIds.length > 0) {
            queryBuilder.andWhere('product.categoryId IN (:...categoryIds)', {
                categoryIds,
            });
        }

        // Price range
        if (priceRange?.min !== undefined) {
            queryBuilder.andWhere('product.price >= :minPrice', {
                minPrice: priceRange.min,
            });
        }
        if (priceRange?.max !== undefined) {
            queryBuilder.andWhere('product.price <= :maxPrice', {
                maxPrice: priceRange.max,
            });
        }

        // Stock filter
        if (inStock === true) {
            queryBuilder.andWhere(
                '(product.hasVariants = false AND product.stockQuantity > 0) OR ' +
                    '(product.hasVariants = true AND EXISTS (' +
                    'SELECT 1 FROM product_variants pv WHERE pv.product_id = product.id AND pv.stock_quantity > 0 AND pv.is_active = true' +
                    '))',
            );
        } else if (inStock === false) {
            queryBuilder.andWhere(
                '(product.hasVariants = false AND product.stockQuantity = 0) OR ' +
                    '(product.hasVariants = true AND NOT EXISTS (' +
                    'SELECT 1 FROM product_variants pv WHERE pv.product_id = product.id AND pv.stock_quantity > 0 AND pv.is_active = true' +
                    '))',
            );
        }

        // Featured filter
        if (featured !== undefined) {
            queryBuilder.andWhere('product.isFeatured = :featured', {
                featured,
            });
        }

        // Always filter active and non-deleted
        queryBuilder
            .andWhere('product.isActive = :isActive', { isActive: true })
            .andWhere('product.deletedAt IS NULL');

        // Apply sorting
        this.applySorting(queryBuilder, sortBy, query);

        // Get total count
        const total = await queryBuilder.getCount();

        // Apply pagination and execute
        queryBuilder.skip(offset).take(limit);
        const products = await queryBuilder.getMany();

        return {
            products: this.transformToSearchBody(products),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    // Search by category
    async searchByCategory(
        categoryId: number,
        options: {
            page?: number;
            limit?: number;
            sortBy?: SortBy;
        } = {},
    ): Promise<SearchResult> {
        return this.searchProducts('', {
            ...options,
            categoryId,
        });
    }

    // Popular/trending products
    async getPopularProducts(limit: number = 10): Promise<ProductSearchBody[]> {
        const products = await this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.options', 'pOptions')
            .leftJoinAndSelect('pOptions.values', 'pOptionVals')
            .leftJoinAndSelect('product.variants', 'variants')
            .leftJoinAndSelect('variants.optionValues', 'variantOptionValues')
            .leftJoinAndSelect('variantOptionValues.optionValue', 'optionValue')
            .leftJoinAndSelect('optionValue.option', 'option')
            .where('product.isActive = :isActive', { isActive: true })
            .andWhere('product.deletedAt IS NULL')
            .orderBy('product.viewCount', 'DESC')
            .addOrderBy('product.ratingAverage', 'DESC')
            .limit(limit)
            .getMany();

        return this.transformToSearchBody(products);
    }

    // Related products
    async getRelatedProducts(
        productId: number,
        limit: number = 5,
    ): Promise<ProductSearchBody[]> {
        const currentProduct = await this.productRepository.findOne({
            where: { id: productId },
            relations: ['category'],
        });

        if (!currentProduct) {
            return [];
        }

        const products = await this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.options', 'pOptions')
            .leftJoinAndSelect('pOptions.values', 'pOptionVals')
            .leftJoinAndSelect('product.variants', 'variants')
            .leftJoinAndSelect('variants.optionValues', 'variantOptionValues')
            .leftJoinAndSelect('variantOptionValues.optionValue', 'optionValue')
            .leftJoinAndSelect('optionValue.option', 'option')
            .where('product.categoryId = :categoryId', {
                categoryId: currentProduct.categoryId,
            })
            .andWhere('product.id != :productId', { productId })
            .andWhere('product.isActive = :isActive', { isActive: true })
            .andWhere('product.deletedAt IS NULL')
            .orderBy('product.ratingAverage', 'DESC')
            .addOrderBy('product.viewCount', 'DESC')
            .limit(limit)
            .getMany();

        return this.transformToSearchBody(products);
    }
}
