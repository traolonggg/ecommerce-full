import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { ProductService } from './product.service';
import { Product } from './entities/product.entity';
import { Category } from '../category/entities/category.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductOption } from './entities/product-option.entity';
import { ProductOptionValue } from './entities/product-option-value.entity';
import { VariantOptionValue } from './entities/variant-option-value.entity';
import { ProductSearchElkService } from './product-search-elk.service';
import { I18nResolverService } from '../i18n/i18n-resolver.service';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

/**
 * Fixture "database" of categories used as ground truth for Property 3:
 * a request is accepted iff a category with that id exists and is not
 * soft-deleted.
 */
const ACTIVE_CATEGORY_IDS = [1, 2, 3];
const SOFT_DELETED_CATEGORY_IDS = [4, 5];

const categoryExistsAndNotDeleted = (categoryId: number): boolean =>
    ACTIVE_CATEGORY_IDS.includes(categoryId);

/** categoryId domain required by the task: existing/active, existing/soft-deleted,
 * never-existed, zero, negative, and out-of-range (near Number.MAX_SAFE_INTEGER). */
const categoryIdArbitrary = fc.oneof(
    fc.constantFrom(...ACTIVE_CATEGORY_IDS),
    fc.constantFrom(...SOFT_DELETED_CATEGORY_IDS),
    fc.integer({ min: 1000, max: 100_000 }),
    fc.constant(0),
    fc.integer({ min: -1_000_000, max: -1 }),
    fc.integer({ min: Number.MAX_SAFE_INTEGER - 1000, max: Number.MAX_SAFE_INTEGER }),
);

describe('ProductService - categoryId validation (Property 3)', () => {
    let service: ProductService;
    let categoryRepository: jest.Mocked<Pick<Repository<Category>, 'findOne'>>;
    let productRepository: jest.Mocked<Pick<Repository<Product>, 'findOne'>>;
    let fakeManager: { create: jest.Mock; save: jest.Mock; update: jest.Mock };
    let dataSource: { transaction: jest.Mock };

    const existingProductEntity = {
        id: 1,
        categoryId: 1,
        images: [],
        variants: [],
        reviews: [],
        translations: [],
        attributes: [],
        options: [],
    } as unknown as Product;

    beforeEach(async () => {
        categoryRepository = { findOne: jest.fn() } as unknown as jest.Mocked<
            Pick<Repository<Category>, 'findOne'>
        >;

        productRepository = {
            findOne: jest.fn().mockResolvedValue(existingProductEntity),
        } as unknown as jest.Mocked<Pick<Repository<Product>, 'findOne'>>;

        fakeManager = {
            create: jest.fn((_entity: unknown, data: unknown) => data),
            save: jest.fn(async (_entity: unknown, data: unknown) => ({
                id: 1,
                ...(data as object),
            })),
            update: jest.fn().mockResolvedValue(undefined),
        };

        dataSource = {
            transaction: jest.fn(
                async (cb: (manager: unknown) => Promise<unknown>) =>
                    cb(fakeManager),
            ),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ProductService,
                {
                    provide: getRepositoryToken(Product),
                    useValue: productRepository,
                },
                {
                    provide: getRepositoryToken(Category),
                    useValue: categoryRepository,
                },
                { provide: getRepositoryToken(ProductVariant), useValue: {} },
                { provide: getRepositoryToken(ProductOption), useValue: {} },
                {
                    provide: getRepositoryToken(ProductOptionValue),
                    useValue: {},
                },
                {
                    provide: getRepositoryToken(VariantOptionValue),
                    useValue: {},
                },
                { provide: DataSource, useValue: dataSource },
                {
                    provide: ProductSearchElkService,
                    useValue: {
                        indexProduct: jest.fn(),
                        removeProductFromIndex: jest.fn(),
                    },
                },
                {
                    provide: I18nResolverService,
                    useValue: { applyProduct: jest.fn((entity) => entity) },
                },
                {
                    provide: SupabaseService,
                    useValue: {
                        toPublicUrl: jest.fn((url: string) => url),
                        toStoragePath: jest.fn((url: string) => url),
                    },
                },
            ],
        }).compile();

        service = module.get<ProductService>(ProductService);

        // Make the mocked category repository behave like a real repository
        // constrained to `deletedAt IS NULL`, driven by the fixture above.
        categoryRepository.findOne.mockImplementation(
            async ({ where }: { where: { id: number } }) => {
                const { id } = where;
                return ACTIVE_CATEGORY_IDS.includes(id)
                    ? ({ id, deletedAt: null } as Category)
                    : null;
            },
        );
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const buildCreateDto = (categoryId: number): CreateProductDto =>
        ({
            categoryId,
            name: 'Property Test Product',
            slug: `property-test-product-${Math.random().toString(36).slice(2)}`,
            price: 100_000,
            sku: `SKU-${Math.random().toString(36).slice(2)}`,
        }) as CreateProductDto;

    const expectAcceptanceMatchesGroundTruth = async (
        categoryId: number,
        run: () => Promise<unknown>,
    ) => {
        const expectedAccepted = categoryExistsAndNotDeleted(categoryId);

        let threw = false;
        let thrownError: unknown;
        try {
            await run();
        } catch (error) {
            threw = true;
            thrownError = error;
        }

        if (expectedAccepted) {
            expect(threw).toBe(false);
        } else {
            expect(threw).toBe(true);
            expect(thrownError).toBeInstanceOf(BadRequestException);
        }
    };

    it('accepts product creation iff categoryId references an existing, non-deleted category', async () => {
        await fc.assert(
            fc.asyncProperty(categoryIdArbitrary, async (categoryId) => {
                await expectAcceptanceMatchesGroundTruth(categoryId, () =>
                    service.create(buildCreateDto(categoryId)),
                );
            }),
            { numRuns: 100 },
        );
    });

    it('accepts product update iff categoryId references an existing, non-deleted category', async () => {
        await fc.assert(
            fc.asyncProperty(categoryIdArbitrary, async (categoryId) => {
                const dto: UpdateProductDto = { categoryId };
                await expectAcceptanceMatchesGroundTruth(categoryId, () =>
                    service.update(1, dto),
                );
            }),
            { numRuns: 100 },
        );
    });
});
