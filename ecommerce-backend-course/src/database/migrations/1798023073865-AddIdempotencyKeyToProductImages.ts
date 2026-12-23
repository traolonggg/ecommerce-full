import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds a nullable `idempotency_key` column to `product_images` with a unique
 * index, so repeated upload attempts carrying the same client-generated key
 * can be detected instead of producing duplicate rows (see design.md,
 * "3. Idempotent upload ảnh" / Requirement 3.3).
 *
 * Postgres unique indexes treat every NULL as distinct from every other
 * value, so existing rows (and any client that omits the key) keep working
 * unaffected — only two rows sharing the *same non-null* key collide.
 *
 * `IF NOT EXISTS` guards make this migration safe to run even in
 * environments (e.g. local dev, where TypeOrmConfigService forces
 * `synchronize: true`) where the column may already have been created by
 * schema sync before this migration ships.
 */
export class AddIdempotencyKeyToProductImages1798023073865
    implements MigrationInterface
{
    name = 'AddIdempotencyKeyToProductImages1798023073865';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "product_images"
            ADD COLUMN IF NOT EXISTS "idempotency_key" text
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS "UQ_product_images_idempotency_key"
            ON "product_images" ("idempotency_key")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX IF EXISTS "UQ_product_images_idempotency_key"
        `);

        await queryRunner.query(`
            ALTER TABLE "product_images"
            DROP COLUMN IF EXISTS "idempotency_key"
        `);
    }
}
