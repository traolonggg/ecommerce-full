/**
 * Relational integrity check for `products.category_id` references.
 *
 * Operational tool (Requirement 4.3): scans the `products` table for rows
 * whose `category_id` does not reference an existing, non-soft-deleted
 * `categories` row, and prints a JSON report to stdout.
 *
 * Run via: `npm run check:integrity`
 *
 * This script always exits with code 0 — it is a reporting tool, not a
 * CI gate by itself. A future CI step that wraps this script can decide
 * how to interpret the `invalidCategoryReferences` array (e.g. fail the
 * build when it is non-empty).
 */
import { DataSource, QueryRunner } from 'typeorm';
import dataSource from '../src/database/data-source';

interface InvalidCategoryReferenceRow {
    productId: number;
    categoryId: number;
}

export interface InvalidCategoryReference {
    productId: number;
    categoryId: number;
    reason: 'category_not_found_or_deleted';
}

export interface IntegrityReport {
    checkedAt: string;
    invalidCategoryReferences: InvalidCategoryReference[];
}

/**
 * Core query for Property 4: finds every non-soft-deleted product whose
 * `category_id` does not reference an existing, non-soft-deleted category.
 *
 * Exported so tests can call this exact function directly against a
 * controlled fixture (e.g. rows inserted inside a transaction that is
 * rolled back afterwards) instead of re-implementing the query as a
 * separate "reference" SQL statement, which would only prove the two SQL
 * statements agree with each other rather than with an independent model.
 *
 * @param dataSource initialized TypeORM DataSource to query through.
 * @param queryRunner optional QueryRunner to scope the query to (e.g. a
 *   transaction's connection in tests). When omitted, `dataSource` runs the
 *   query through its own pool/connection, which is the normal operational
 *   path used by `main()` below.
 */
export async function findInvalidCategoryReferences(
    dataSource: DataSource,
    queryRunner?: QueryRunner,
): Promise<InvalidCategoryReference[]> {
    const rows: InvalidCategoryReferenceRow[] = await dataSource.query(
        `
        SELECT p.id AS "productId", p.category_id AS "categoryId"
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id AND c.deleted_at IS NULL
        WHERE p.deleted_at IS NULL AND c.id IS NULL
        `,
        undefined,
        queryRunner,
    );

    return rows.map((row) => ({
        productId: row.productId,
        categoryId: row.categoryId,
        reason: 'category_not_found_or_deleted',
    }));
}

async function buildReport(dataSource: DataSource): Promise<IntegrityReport> {
    const invalidCategoryReferences =
        await findInvalidCategoryReferences(dataSource);

    return {
        checkedAt: new Date().toISOString(),
        invalidCategoryReferences,
    };
}

async function main(): Promise<void> {
    await dataSource.initialize();

    try {
        const report = await buildReport(dataSource);
        console.log(JSON.stringify(report, null, 2));
    } finally {
        await dataSource.destroy();
    }
}

// Only run as a side effect when this file is executed directly (e.g. via
// `npm run check:integrity` / `ts-node scripts/check-relational-integrity.ts`).
// Guarding on `require.main === module` keeps this file safely importable
// from tests (e.g. `check-relational-integrity.spec.ts` importing
// `findInvalidCategoryReferences`) without triggering a real DB connection
// and `process.exit`, which would otherwise kill the importing process.
if (require.main === module) {
    main()
        .then(() => {
            process.exit(0);
        })
        .catch((error) => {
            console.error(
                JSON.stringify({
                    checkedAt: new Date().toISOString(),
                    error:
                        error instanceof Error ? error.message : String(error),
                }),
            );
            // Still exit 0: this is a reporting tool, not a gate. A failure
            // to run the check is surfaced clearly on stdout/stderr for the
            // operator or caller to notice, without crashing the process.
            process.exit(0);
        });
}
