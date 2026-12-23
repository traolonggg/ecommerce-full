import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProductImageService } from './product-image.service';
import { ProductImage } from './entities/product-image.entity';
import { SupabaseService } from '../supabase/supabase.service';
import { UploadedFileDto } from './dto/upload-files-response.dto';

/**
 * In-memory, array-backed fake Repository<ProductImage>. Implements only the
 * subset of the TypeORM Repository API that `ProductImageService` actually
 * calls (`findOne`, `create`, `save`), but with real stateful semantics
 * across calls so a whole sequence of service invocations can be replayed
 * faithfully against it, the way a real Postgres table would behave.
 */
class FakeProductImageRepository {
    rows: ProductImage[] = [];
    private nextId = 1;

    async findOne(options: {
        where: { productId: number; idempotencyKey?: string | null };
    }): Promise<ProductImage | null> {
        const { productId, idempotencyKey } = options.where;
        return (
            this.rows.find(
                (row) =>
                    row.productId === productId &&
                    row.idempotencyKey === idempotencyKey,
            ) ?? null
        );
    }

    create(partial: Partial<ProductImage>): ProductImage {
        // Mirrors TypeORM's `create`: builds a detached (unsaved) entity.
        return { ...partial } as ProductImage;
    }

    async update(
        criteria: { productId: number; isPrimary: boolean },
        partial: Partial<ProductImage>,
    ): Promise<void> {
        // Mirrors TypeORM's `update(criteria, partial)`: bulk-updates every
        // row matching `criteria` in place, without loading/saving entities.
        for (const row of this.rows) {
            if (
                row.productId === criteria.productId &&
                row.isPrimary === criteria.isPrimary
            ) {
                Object.assign(row, partial);
            }
        }
    }

    async save(entity: ProductImage): Promise<ProductImage> {
        if (entity.id == null) {
            entity.id = this.nextId++;
            this.rows.push(entity);
        } else {
            const index = this.rows.findIndex((row) => row.id === entity.id);
            if (index >= 0) {
                this.rows[index] = entity;
            } else {
                this.rows.push(entity);
            }
        }
        return entity;
    }

    reset(): void {
        this.rows = [];
        this.nextId = 1;
    }
}

const buildUploadedFile = (index: number): UploadedFileDto => ({
    originalName: `photo-${index}.png`,
    filename: `photo-${index}.png`,
    path: `product-1/photo-${index}.png`,
    publicUrl: `https://storage.example/product-1/photo-${index}.png`,
    size: 1024,
    mimetype: 'image/png',
});

/** A small pool of reusable idempotency keys so the generator can produce
 * retries (same key reused across actions) alongside genuinely unique keys
 * and the "no key supplied" (backward-compatible) case. */
const REUSABLE_KEYS = ['idem-a', 'idem-b', 'idem-c'];

const idempotencyKeyArbitrary = fc.oneof(
    { weight: 2, arbitrary: fc.constant(undefined) },
    { weight: 3, arbitrary: fc.constantFrom(...REUSABLE_KEYS) },
    { weight: 2, arbitrary: fc.uuid() },
);

/** One logical "upload attempt" by an admin for a single product. */
const uploadAttemptArbitrary = fc.record({
    idempotencyKey: idempotencyKeyArbitrary,
    isPrimary: fc.boolean(),
    // Simulates "storage upload succeeded but the API response was lost",
    // followed by the client retrying the SAME logical attempt with the
    // SAME Idempotency-Key header - i.e. calling the dedupe-aware method
    // twice for one attempt instead of once.
    isTransientFailureThenRetry: fc.boolean(),
});

const uploadSequenceArbitrary = fc.array(uploadAttemptArbitrary, {
    minLength: 1,
    maxLength: 15,
});

describe('ProductImageService.createProductImageFromUpload - Property 2', () => {
    const PRODUCT_ID = 1;
    let service: ProductImageService;
    let repository: FakeProductImageRepository;

    beforeEach(async () => {
        repository = new FakeProductImageRepository();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ProductImageService,
                {
                    provide: getRepositoryToken(ProductImage),
                    useValue: repository,
                },
                {
                    provide: SupabaseService,
                    useValue: {
                        toPublicUrl: jest.fn((path: string) => path),
                        toStoragePath: jest.fn((path: string) => path),
                    },
                },
            ],
        }).compile();

        service = module.get<ProductImageService>(ProductImageService);
    });

    it('never leaves more than one isPrimary=true row per product after any sequence of upload attempts/retries', async () => {
        await fc.assert(
            fc.asyncProperty(uploadSequenceArbitrary, async (sequence) => {
                repository.reset();

                let fileIndex = 0;
                for (const attempt of sequence) {
                    const uploadedFile = buildUploadedFile(fileIndex++);
                    const callsForThisAttempt =
                        attempt.isTransientFailureThenRetry ? 2 : 1;

                    for (let call = 0; call < callsForThisAttempt; call++) {
                        await service.createProductImageFromUpload(
                            PRODUCT_ID,
                            uploadedFile,
                            undefined,
                            undefined,
                            attempt.isPrimary,
                            attempt.idempotencyKey,
                        );
                    }
                }

                const primaryCount = repository.rows.filter(
                    (row) =>
                        row.productId === PRODUCT_ID && row.isPrimary === true,
                ).length;

                expect(primaryCount).toBeLessThanOrEqual(1);
            }),
            { numRuns: 100 },
        );
    });
});
