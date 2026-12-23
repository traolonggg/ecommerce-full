/**
 * Property 4 (design.md): the set of products that
 * `findInvalidCategoryReferences` reports as having an invalid
 * `categoryId` must equal exactly the set computed by an independent
 * reference model over the same generated fixture data.
 *
 * This uses the REAL local dev Postgres database (same connection info as
 * `src/database/data-source.ts`) rather than mocks, because the property
 * is about genuine SQL join/filter behaviour. Every fixture is inserted and
 * checked inside a single database transaction that is always rolled back
 * (`queryRunner.rollbackTransaction()` in a `finally`), so no fixture row
 * is ever committed and the real `products`/`categories` tables are left
 * byte-for-byte unchanged after the suite runs.
 *
 * `products.category_id` has a live `FOREIGN KEY ... REFERENCES
 * categories(id)` constraint, which would prevent inserting a product that
 * points at a category id that was never created ("nonexistent category"
 * fixtures, required by the design doc's property). To allow that fixture
 * shape, the FK constraint is dropped at the start of each transaction via
 * `ALTER TABLE ... DROP CONSTRAINT`. DDL in PostgreSQL is transactional, so
 * the constraint is automatically restored the moment the transaction is
 * rolled back - it never actually leaves the "dropped" state outside of an
 * uncommitted transaction.
 */
import * as fc from 'fast-check';
import { randomUUID } from 'crypto';
import { DataSource, QueryRunner } from 'typeorm';
import { dataSourceOptions } from '../src/database/data-source';
import { findInvalidCategoryReferences } from './check-relational-integrity';

interface CategoryFixture {
    deleted: boolean;
}

interface ProductFixture {
    kind: 'active' | 'deleted' | 'missing';
    pick: number;
}

const categoryFixtureArbitrary: fc.Arbitrary<CategoryFixture> = fc.record({
    deleted: fc.boolean(),
});

const productFixtureArbitrary: fc.Arbitrary<ProductFixture> = fc.record({
    kind: fc.constantFrom('active', 'deleted', 'missing'),
    pick: fc.nat({ max: 1000 }),
});

const fixtureArbitrary = fc.record({
    categories: fc.array(categoryFixtureArbitrary, {
        minLength: 1,
        maxLength: 6,
    }),
    products: fc.array(productFixtureArbitrary, {
        minLength: 1,
        maxLength: 8,
    }),
});

describe('findInvalidCategoryReferences - Property 4', () => {
    let testDataSource: DataSource;
    let queryRunner: QueryRunner;
    let fkConstraintName: string | undefined;

    beforeAll(async () => {
        testDataSource = new DataSource(dataSourceOptions);
        await testDataSource.initialize();

        // Discover the live FK constraint name instead of hardcoding it, so
        // this test keeps working regardless of which migration generated it.
        const fkRows: Array<{ conname: string }> = await testDataSource.query(`
            SELECT conname
            FROM pg_constraint
            WHERE conrelid = 'products'::regclass
              AND contype = 'f'
              AND confrelid = 'categories'::regclass
            LIMIT 1
        `);
        fkConstraintName = fkRows[0]?.conname;

        queryRunner = testDataSource.createQueryRunner();
        await queryRunner.connect();
    });

    afterAll(async () => {
        await queryRunner.release();
        await testDataSource.destroy();
    });

    it('reports exactly the product set flagged by an independent reference computation over the same fixture', async () => {
        await fc.assert(
            fc.asyncProperty(
                fixtureArbitrary,
                async ({ categories, products }) => {
                    await queryRunner.startTransaction();
                    try {
                        if (fkConstraintName) {
                            await queryRunner.query(
                                `ALTER TABLE products DROP CONSTRAINT IF EXISTS "${fkConstraintName}"`,
                            );
                        }

                        // --- Insert the generated categories, tracking the
                        // real DB-assigned ids split by deleted/active. ---
                        const activeCategoryIds: number[] = [];
                        const deletedCategoryIds: number[] = [];

                        for (const category of categories) {
                            const suffix = randomUUID();
                            const rows: Array<{ id: number }> =
                                await queryRunner.query(
                                    `INSERT INTO categories (name, slug, is_active, display_order, deleted_at)
                                     VALUES ($1, $2, true, 0, $3)
                                     RETURNING id`,
                                    [
                                        `Property4 Category ${suffix}`,
                                        `property4-category-${suffix}`,
                                        category.deleted ? new Date() : null,
                                    ],
                                );
                            const id = rows[0].id;
                            if (category.deleted) {
                                deletedCategoryIds.push(id);
                            } else {
                                activeCategoryIds.push(id);
                            }
                        }

                        // Ground truth for "category exists and is not
                        // soft-deleted": exactly the active id set.
                        const activeCategoryIdSet = new Set(activeCategoryIds);

                        // --- Insert the generated products, assigning each
                        // one a categoryId according to its fixture "kind",
                        // falling back to a guaranteed-nonexistent negative
                        // id when there is no category of the requested kind
                        // (or the kind is explicitly "missing"). ---
                        const fixtureProductIds: number[] = [];
                        // Independent reference model: computed directly
                        // from the generated fixture objects in plain JS,
                        // not from a second SQL query.
                        const expectedInvalidProductIds = new Set<number>();
                        let missingSequence = 0;

                        for (const product of products) {
                            let categoryId: number;
                            if (
                                product.kind === 'active' &&
                                activeCategoryIds.length > 0
                            ) {
                                categoryId =
                                    activeCategoryIds[
                                        product.pick % activeCategoryIds.length
                                    ];
                            } else if (
                                product.kind === 'deleted' &&
                                deletedCategoryIds.length > 0
                            ) {
                                categoryId =
                                    deletedCategoryIds[
                                        product.pick %
                                            deletedCategoryIds.length
                                    ];
                            } else {
                                categoryId = -(1000 + missingSequence);
                                missingSequence += 1;
                            }

                            const suffix = randomUUID();
                            const rows: Array<{ id: number }> =
                                await queryRunner.query(
                                    `INSERT INTO products (category_id, name, slug, price, sku)
                                     VALUES ($1, $2, $3, $4, $5)
                                     RETURNING id`,
                                    [
                                        categoryId,
                                        `Property4 Product ${suffix}`,
                                        `property4-product-${suffix}`,
                                        100000,
                                        `P4-${suffix}`,
                                    ],
                                );
                            const productId = rows[0].id;
                            fixtureProductIds.push(productId);

                            if (!activeCategoryIdSet.has(categoryId)) {
                                expectedInvalidProductIds.add(productId);
                            }
                        }

                        // --- Run the real function under test, then narrow
                        // its output down to just this fixture's product
                        // ids, so pre-existing rows in the dev database
                        // (outside our control) can never affect the
                        // comparison. ---
                        const fixtureProductIdSet = new Set(fixtureProductIds);
                        const actual = await findInvalidCategoryReferences(
                            testDataSource,
                            queryRunner,
                        );
                        const actualWithinFixture = actual.filter((row) =>
                            fixtureProductIdSet.has(row.productId),
                        );
                        const actualInvalidProductIds = new Set(
                            actualWithinFixture.map((row) => row.productId),
                        );

                        for (const row of actualWithinFixture) {
                            expect(row.reason).toBe(
                                'category_not_found_or_deleted',
                            );
                        }

                        expect(actualInvalidProductIds).toEqual(
                            expectedInvalidProductIds,
                        );
                    } finally {
                        await queryRunner.rollbackTransaction();
                    }
                },
            ),
            { numRuns: 100 },
        );
    });
});
