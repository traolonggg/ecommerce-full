import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ElasticsearchService } from '@nestjs/elasticsearch';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Product } from '../product/entities/product.entity';
import {
    parseMoney,
    resolveProductListingPrice,
    resolveVariantUnitPrice,
} from '../../shared/utils/product-price.util';
import { SortBy } from './dto/search-product.dto';
import {
    DEFAULT_LOCALE,
    type SupportedLocale,
} from '../../shared/constants/i18n.constants';
import { SupabaseService } from '../supabase/supabase.service';

interface EsSearchResponse<T> {
    hits: { total: { value: number }; hits: Array<{ _source: T }> };
}

type ProductI18nFields = {
    name?: string;
    short_description?: string;
    description?: string;
};

type ProductEsSource = {
    id: number;
    category_id: number;
    category_name?: string;
    name: string;
    slug: string;
    short_description?: string;
    description?: string;
    i18n?: Record<string, ProductI18nFields>;
    category_i18n?: Record<string, { name?: string; description?: string }>;
    price: number;
    compare_at_price?: number;
    stock_quantity: number;
    variant_stock_quantity?: number;
    effective_stock_quantity?: number;
    sku: string;
    has_variants?: boolean;
    weight?: number;
    is_active: boolean;
    is_featured: boolean;
    view_count?: number;
    rating_average?: number;
    review_count?: number;
    created_at: string;
    updated_at: string;
};

@Injectable()
export class ProductSearchElkService implements OnModuleInit, OnModuleDestroy {
    private static readonly PRODUCTS_INDEX = 'products';
    private static readonly REDIS_PREFIX = 'elk:product';
    private static readonly CACHE_TTL_SECONDS = 120;

    private readonly logger = new Logger(ProductSearchElkService.name);
    private redisClient: Redis | null = null;

    constructor(
        private readonly es: ElasticsearchService,
        private readonly configService: ConfigService,
        private readonly supabaseService: SupabaseService,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
    ) {}

    async onModuleInit(): Promise<void> {
        const redisUrl = this.configService.get<string>('REDIS_URL')?.trim();
        const redisHost = this.configService.get<string>('REDIS_HOST')?.trim();
        const redisPortRaw = this.configService.get<string>('REDIS_PORT');
        const redisPort = Number(redisPortRaw);
        const redisPassword = this.configService.get<string>('REDIS_PASSWORD');

        const hasHostConfig =
            !!redisHost &&
            Number.isFinite(redisPort) &&
            redisPort > 0 &&
            redisPort < 65536;

        if (!redisUrl && !hasHostConfig) {
            this.logger.log(
                `Redis cache is disabled (REDIS_URL empty; REDIS_HOST=${redisHost || '(empty)'} REDIS_PORT=${redisPortRaw || '(empty)'}). Set REDIS_URL or valid REDIS_HOST/REDIS_PORT.`,
            );
            return;
        }

        try {
            this.redisClient = redisUrl
                ? new Redis(redisUrl, {
                      lazyConnect: true,
                      maxRetriesPerRequest: 1,
                      retryStrategy: () => null,
                  })
                : new Redis({
                      host: redisHost,
                      port: redisPort,
                      password: redisPassword || undefined,
                      lazyConnect: true,
                      maxRetriesPerRequest: 1,
                      retryStrategy: () => null,
                  });
            this.redisClient.on('error', (err) => {
                this.logger.warn(`Redis ELK connection error: ${err}`);
            });

            await this.redisClient.connect();
            this.logger.log(
                redisUrl
                    ? 'Connected to Redis for ELK cache (REDIS_URL).'
                    : `Connected to Redis for ELK cache (${redisHost}:${redisPort}).`,
            );
        } catch (err) {
            this.redisClient = null;
            this.logger.warn(
                `Redis init failed, fallback to ELK only (${redisUrl || `${redisHost}:${redisPort}`}): ${err}`,
            );
        }
    }

    async onModuleDestroy(): Promise<void> {
        if (!this.redisClient) return;
        await this.redisClient.quit();
        this.redisClient = null;
    }

    private getSearchCacheKey(
        keyword: string,
        options: {
            page?: number;
            limit?: number;
            categoryId?: number;
            minPrice?: number;
            maxPrice?: number;
            isActive?: boolean;
            sortBy?: SortBy;
            locale?: SupportedLocale;
        },
    ): string {
        return `${ProductSearchElkService.REDIS_PREFIX}:search:${JSON.stringify(
            {
                keyword: keyword?.trim() ?? '',
                locale: options.locale ?? DEFAULT_LOCALE,
                ...options,
            },
        )}`;
    }

    private getSuggestCacheKey(
        query: string,
        size: number,
        locale: SupportedLocale,
    ): string {
        return `${ProductSearchElkService.REDIS_PREFIX}:suggest:${locale}:${query.trim()}:${size}`;
    }

    private buildSearchFields(locale?: SupportedLocale): string[] {
        const base = [
            'name^2',
            'short_description',
            'description',
            'sku^1.5',
            'slug',
            'category_name',
        ];
        if (!locale || locale === DEFAULT_LOCALE) {
            return base;
        }
        const p = `i18n.${locale}`;
        return [
            `${p}.name^3`,
            `${p}.short_description^2`,
            `${p}.description`,
            `category_i18n.${locale}.name^2`,
            ...base.map((f) => f.replace('^2', '^1').replace('^1.5', '^1')),
        ];
    }

    private resolveLocalizedProductFields(
        source: ProductEsSource,
        locale?: SupportedLocale,
    ): { name: string; shortDescription: string; description: string } {
        if (locale && locale !== DEFAULT_LOCALE) {
            const t = source.i18n?.[locale];
            if (t?.name) {
                return {
                    name: t.name,
                    shortDescription:
                        t.short_description ?? source.short_description ?? '',
                    description: t.description ?? source.description ?? '',
                };
            }
        }
        return {
            name: source.name,
            shortDescription: source.short_description ?? '',
            description: source.description ?? '',
        };
    }

    private resolveCategoryName(
        source: ProductEsSource,
        locale?: SupportedLocale,
    ): string {
        if (locale && locale !== DEFAULT_LOCALE) {
            const t = source.category_i18n?.[locale]?.name;
            if (t) return t;
        }
        return source.category_name ?? '';
    }

    private buildSort(sortBy: SortBy | undefined, locale?: SupportedLocale) {
        const nameField =
            locale && locale !== DEFAULT_LOCALE
                ? `i18n.${locale}.name.keyword`
                : 'name.keyword';
        const nameSort = {
            [nameField]: {
                order: 'asc',
                unmapped_type: 'keyword',
                missing: '_last',
            },
        };
        const nameSortDesc = {
            [nameField]: {
                order: 'desc',
                unmapped_type: 'keyword',
                missing: '_last',
            },
        };

        switch (sortBy) {
            case SortBy.PRICE_ASC:
                return [{ price: 'asc' }];
            case SortBy.PRICE_DESC:
                return [{ price: 'desc' }];
            case SortBy.RATING_DESC:
                return [{ rating_average: 'desc' }];
            case SortBy.NAME_ASC:
                return [nameSort];
            case SortBy.NAME_DESC:
                return [nameSortDesc];
            case SortBy.CREATED_DESC:
                return [{ created_at: 'desc' }];
            case SortBy.RELEVANCE:
            default:
                return [{ _score: 'desc' }, { created_at: 'desc' }];
        }
    }

    private async getCache<T>(key: string): Promise<T | null> {
        if (!this.redisClient) return null;
        try {
            const raw = await this.redisClient.get(key);
            return raw ? (JSON.parse(raw) as T) : null;
        } catch (err) {
            this.logger.warn(`Redis get cache failed (${key}): ${err}`);
            return null;
        }
    }

    private async setCache<T>(key: string, data: T): Promise<void> {
        if (!this.redisClient) return;
        try {
            await this.redisClient.set(
                key,
                JSON.stringify(data),
                'EX',
                ProductSearchElkService.CACHE_TTL_SECONDS,
            );
        } catch (err) {
            this.logger.warn(`Redis set cache failed (${key}): ${err}`);
        }
    }

    private async clearAllElkCache(): Promise<void> {
        if (!this.redisClient) return;
        try {
            const keys = await this.redisClient.keys(
                `${ProductSearchElkService.REDIS_PREFIX}:*`,
            );
            if (keys.length > 0) {
                await this.redisClient.del(keys);
            }
        } catch (err) {
            this.logger.warn(`Redis clear cache failed: ${err}`);
        }
    }

    async searchProducts(
        keyword: string,
        options: {
            page?: number;
            limit?: number;
            categoryId?: number;
            minPrice?: number;
            maxPrice?: number;
            isActive?: boolean;
            sortBy?: SortBy;
            locale?: SupportedLocale;
        } = {},
    ) {
        const cacheKey = this.getSearchCacheKey(keyword, options);
        const cachedData = await this.getCache<{
            products: Array<{
                id: number;
                name: string;
                slug: string;
                shortDescription: string;
                description: string;
                price: number;
                compareAtPrice: number | null;
                stockQuantity: number;
                sku: string;
                hasVariants: boolean;
                isActive: boolean;
                isFeatured: boolean;
                categoryId: number;
                categoryName: string;
                ratingAverage: number;
                reviewCount: number;
                imageUrl: string;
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
            }>;
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        }>(cacheKey);
        if (cachedData) {
            return cachedData;
        }

        const {
            page = 1,
            limit = 20,
            categoryId,
            minPrice,
            maxPrice,
            sortBy,
            locale = DEFAULT_LOCALE,
        } = options;

        const must: any[] = [{ term: { is_active: true } }];

        if (keyword && keyword.trim()) {
            must.push({
                multi_match: {
                    query: keyword,
                    fields: this.buildSearchFields(locale),
                    fuzziness: 'AUTO',
                },
            });
        }

        if (categoryId) {
            must.push({ term: { category_id: categoryId } });
        }

        const filter: any[] = [];
        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.push({
                range: {
                    price: {
                        ...(minPrice !== undefined ? { gte: minPrice } : {}),
                        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
                    },
                },
            });
        }

        const resp = (await this.es.search({
            index: ProductSearchElkService.PRODUCTS_INDEX,
            from: (page - 1) * limit,
            size: limit,
            query: {
                bool: { must, filter } as any,
            },
            sort: this.buildSort(sortBy, locale) as any,
        })) as unknown as EsSearchResponse<ProductEsSource> & {
            hits: EsSearchResponse<ProductEsSource>['hits'];
        };

        const productIds = resp.hits.hits.map((h) => h._source.id);
        const productDetailMap = new Map<number, Product>();
        const imageUrlMap = new Map<number, string>();
        if (productIds.length > 0) {
            const productsWithImages = await this.productRepository.find({
                where: { id: In(productIds) },
                relations: [
                    'images',
                    'options',
                    'options.values',
                    'variants',
                    'variants.optionValues',
                    'variants.optionValues.optionValue',
                    'variants.optionValues.optionValue.option',
                    'attributes',
                ],
            });

            productsWithImages.forEach((product) => {
                productDetailMap.set(product.id, product);
                imageUrlMap.set(product.id, this.getProductImageUrl(product));
            });
        }

        const result = {
            products: resp.hits.hits.map((h) => {
                const productFromDb = productDetailMap.get(h._source.id);
                const localized = this.resolveLocalizedProductFields(
                    h._source,
                    locale,
                );
                return {
                    id: h._source.id,
                    name: localized.name,
                    slug: h._source.slug,
                    shortDescription: localized.shortDescription,
                    description: localized.description,
                    price: productFromDb
                        ? resolveProductListingPrice(productFromDb)
                        : parseMoney(h._source.price),
                    compareAtPrice: h._source.compare_at_price ?? null,
                    stockQuantity:
                        h._source.effective_stock_quantity ??
                        h._source.stock_quantity,
                    sku: h._source.sku,
                    hasVariants: h._source.has_variants ?? false,
                    isActive: h._source.is_active,
                    isFeatured: h._source.is_featured,
                    categoryId: h._source.category_id,
                    categoryName: this.resolveCategoryName(h._source, locale),
                    ratingAverage: h._source.rating_average ?? 0,
                    reviewCount: h._source.review_count ?? 0,
                    imageUrl:
                        imageUrlMap.get(h._source.id) ||
                        this.supabaseService.getDefaultImageUrl(),
                    variants: (productFromDb?.variants || []).map(
                        (variant) => ({
                            id: variant.id,
                            sku: variant.sku,
                            price: productFromDb
                                ? resolveVariantUnitPrice(
                                      productFromDb,
                                      variant,
                                  )
                                : variant.price != null
                                  ? parseMoney(variant.price)
                                  : null,
                            compareAtPrice:
                                variant.compareAtPrice != null
                                    ? Number(variant.compareAtPrice)
                                    : null,
                            stockQuantity: variant.stockQuantity,
                            isActive: variant.isActive,
                            optionValues: (variant.optionValues || []).map(
                                (optionValueLink) => ({
                                    option:
                                        optionValueLink.optionValue?.option
                                            ?.name || '',
                                    value:
                                        optionValueLink.optionValue?.label ||
                                        '',
                                    rawValue:
                                        optionValueLink.optionValue?.value ||
                                        '',
                                }),
                            ),
                        }),
                    ),
                    options: this.mapProductOptionsForSearch(productFromDb),
                };
            }),
            total: resp.hits.total.value,
            page,
            limit,
            totalPages: Math.ceil(resp.hits.total.value / limit),
        };

        await this.setCache(cacheKey, result);
        return result;
    }

    private mapProductOptionsForSearch(product: Product | undefined): Array<{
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
    }> {
        if (!product?.options?.length) {
            return [];
        }
        return product.options
            .slice()
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
            .map((opt) => ({
                id: opt.id,
                name: opt.name,
                type: opt.type,
                displayOrder: opt.displayOrder,
                values: (opt.values || [])
                    .slice()
                    .sort(
                        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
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
            }));
    }

    private buildI18nFromProduct(
        product: Product,
    ): Record<string, ProductI18nFields> {
        const i18n: Record<string, ProductI18nFields> = {};
        for (const row of product.translations ?? []) {
            const code = row.locale?.code;
            if (!code || code === DEFAULT_LOCALE) continue;
            i18n[code] = {
                name: row.name,
                short_description: row.shortDescription ?? '',
                description: row.description ?? '',
            };
        }
        return i18n;
    }

    productToEsDocument(product: Product): Record<string, unknown> {
        const variantStockQty = (product.variants || []).reduce(
            (acc, item) => acc + (item.isActive ? item.stockQuantity : 0),
            0,
        );
        const stockQty = Number(product.stockQuantity);
        const effectiveStockQty = product.hasVariants
            ? variantStockQty
            : stockQty;
        const toIso = (d: Date | string | undefined) =>
            d instanceof Date ? d.toISOString() : String(d ?? '');

        return {
            id: product.id,
            category_id: product.categoryId,
            category_name: product.category?.name ?? '',
            name: product.name,
            slug: product.slug,
            short_description: product.shortDescription ?? '',
            description: product.description ?? '',
            price: resolveProductListingPrice(product),
            compare_at_price:
                product.compareAtPrice != null
                    ? Number(product.compareAtPrice)
                    : null,
            stock_quantity: stockQty,
            variant_stock_quantity: variantStockQty,
            effective_stock_quantity: effectiveStockQty,
            stock_status: effectiveStockQty > 0 ? 'in_stock' : 'out_of_stock',
            sku: product.sku,
            has_variants: product.hasVariants,
            weight: product.weight != null ? Number(product.weight) : null,
            is_active: product.isActive,
            is_featured: product.isFeatured,
            view_count: product.viewCount ?? 0,
            rating_average: Number(product.ratingAverage ?? 0),
            review_count: product.reviewCount ?? 0,
            i18n: this.buildI18nFromProduct(product),
            created_at: toIso(product.createdAt),
            updated_at: toIso(product.updatedAt),
        };
    }

    async indexProduct(product: Product): Promise<void> {
        try {
            let entity = product;
            if (!product.translations?.length) {
                const loaded = await this.productRepository.findOne({
                    where: { id: product.id },
                    relations: {
                        translations: { locale: true },
                        category: { translations: { locale: true } },
                    },
                });
                if (loaded) entity = loaded;
            }

            const doc = this.productToEsDocument(entity);
            if (entity.category?.translations?.length) {
                const categoryI18n: Record<
                    string,
                    { name?: string; description?: string }
                > = {};
                for (const ct of entity.category.translations) {
                    const code = ct.locale?.code;
                    if (!code || code === DEFAULT_LOCALE) continue;
                    categoryI18n[code] = {
                        name: ct.name,
                        description: ct.description ?? '',
                    };
                }
                doc.category_i18n = categoryI18n;
            }

            await this.es.index({
                index: ProductSearchElkService.PRODUCTS_INDEX,
                id: String(product.id),
                document: doc,
            });
            await this.clearAllElkCache();
        } catch (err) {
            this.logger.warn(
                `Elasticsearch index product ${product.id} failed: ${err}`,
            );
        }
    }

    async removeProductFromIndex(productId: number): Promise<void> {
        try {
            await this.es.delete(
                {
                    index: ProductSearchElkService.PRODUCTS_INDEX,
                    id: String(productId),
                },
                { ignore: [404] },
            );
            await this.clearAllElkCache();
        } catch (err) {
            this.logger.warn(
                `Elasticsearch delete product ${productId} failed: ${err}`,
            );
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

    async suggest(
        query: string,
        size = 5,
        locale: SupportedLocale = DEFAULT_LOCALE,
    ): Promise<Array<{ name: string; slug: string }>> {
        if (!query || !query.trim()) return [];

        const cacheKey = this.getSuggestCacheKey(query, size, locale);
        const cachedData =
            await this.getCache<Array<{ name: string; slug: string }>>(
                cacheKey,
            );
        if (cachedData) {
            return cachedData;
        }

        const nameField =
            locale !== DEFAULT_LOCALE ? `i18n.${locale}.name` : 'name';
        const nameSortField =
            locale !== DEFAULT_LOCALE
                ? `i18n.${locale}.name.keyword`
                : 'name.keyword';

        const resp = (await this.es.search({
            index: ProductSearchElkService.PRODUCTS_INDEX,
            size,
            query: {
                bool: {
                    must: [{ term: { is_active: true } }],
                    should: [
                        { match_phrase_prefix: { [nameField]: query } } as any,
                        { match_phrase_prefix: { name: query } } as any,
                    ],
                    minimum_should_match: 1,
                },
            },
            sort: [
                {
                    [nameSortField]: {
                        order: 'asc',
                        unmapped_type: 'keyword',
                        missing: '_last',
                    },
                },
                { 'name.keyword': { order: 'asc', unmapped_type: 'keyword' } },
            ] as any,
        })) as unknown as EsSearchResponse<ProductEsSource> & {
            hits: EsSearchResponse<ProductEsSource>['hits'];
        };

        const result = resp.hits.hits.map((h) => {
            const localized = this.resolveLocalizedProductFields(
                h._source,
                locale,
            );
            return {
                name: localized.name,
                slug: h._source.slug,
            };
        });
        await this.setCache(cacheKey, result);
        return result;
    }

    async indexAllProducts(): Promise<{ indexed: number; failed: number }> {
        const products = await this.productRepository.find({
            relations: {
                translations: { locale: true },
                category: { translations: { locale: true } },
                images: true,
                variants: true,
            },
        });

        let indexed = 0;
        let failed = 0;
        for (const product of products) {
            try {
                await this.indexProduct(product);
                indexed++;
            } catch {
                failed++;
            }
        }
        this.logger.log("Reindex complete: indexed=" + String(indexed) + " failed=" + String(failed));
        return { indexed, failed };
    }
}