import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RedisService } from '../../shared/services/redis.service';
import { SupabaseService } from '../supabase/supabase.service';

export type DependencyStatus = 'ok' | 'error';

export interface HealthCheckResult {
    status: 'ok' | 'degraded';
    dependencies: {
        postgres: DependencyStatus;
        redis: DependencyStatus;
        storage: DependencyStatus;
    };
}

type DependencyName = keyof HealthCheckResult['dependencies'];

@Injectable()
export class HealthService {
    private readonly logger = new Logger(HealthService.name);

    constructor(
        @InjectDataSource() private readonly dataSource: DataSource,
        private readonly redisService: RedisService,
        private readonly supabaseService: SupabaseService,
    ) {}

    /**
     * Runs the PostgreSQL, Redis and Supabase Storage checks in parallel.
     * A failure in any single dependency must not prevent the others from
     * being evaluated, so `Promise.allSettled` is used instead of
     * `Promise.all` — one rejected check is isolated and reported as
     * `'error'` without throwing out of this method.
     */
    async checkHealth(): Promise<HealthCheckResult> {
        const [postgres, redis, storage] = await Promise.allSettled([
            this.checkPostgres(),
            this.checkRedis(),
            this.checkStorage(),
        ]);

        const dependencies: HealthCheckResult['dependencies'] = {
            postgres: this.toStatus(postgres, 'postgres'),
            redis: this.toStatus(redis, 'redis'),
            storage: this.toStatus(storage, 'storage'),
        };

        const status: HealthCheckResult['status'] = Object.values(
            dependencies,
        ).includes('error')
            ? 'degraded'
            : 'ok';

        return { status, dependencies };
    }

    private async checkPostgres(): Promise<void> {
        await this.dataSource.query('SELECT 1');
    }

    private async checkRedis(): Promise<void> {
        const client = this.redisService.getClient();
        if (!client) {
            throw new Error('Redis client is not initialized');
        }
        await client.ping();
    }

    private async checkStorage(): Promise<void> {
        const { error } = await this.supabaseService
            .getClient()
            .storage.listBuckets();
        if (error) {
            throw error;
        }
    }

    private toStatus(
        result: PromiseSettledResult<void>,
        dependency: DependencyName,
    ): DependencyStatus {
        if (result.status === 'fulfilled') {
            return 'ok';
        }

        const reason = result.reason;
        this.logger.warn(
            `Health check failed for "${dependency}": ${
                reason instanceof Error ? reason.message : String(reason)
            }`,
        );
        return 'error';
    }

    async analyzeDatabaseStats(): Promise<any> {
        try {
            // Count records in each table
            const stats = {
                tables: {},
                timestamp: new Date().toISOString(),
            };

            const tables = [
                'user',
                'product',
                'category',
                'product_image',
                'order',
                'order_item',
                'coupon',
                'wishlist',
                'payment',
                'account',
                'profile',
                'session',
            ];

            for (const table of tables) {
                try {
                    const result = await this.dataSource.query(
                        `SELECT COUNT(*) as count FROM "${table}" LIMIT 1`,
                    );
                    stats.tables[table] = {
                        count: parseInt(result[0]?.count || 0),
                        exists: true,
                    };
                } catch (error) {
                    stats.tables[table] = {
                        count: 0,
                        exists: false,
                        error: error instanceof Error ? error.message : String(error),
                    };
                }
            }

            // Sample data from main tables
            const sampleData = {};

            // Sample categories - gracefully handle missing table
            try {
                const categories = await this.dataSource.query(
                    `SELECT id, name, slug FROM "category" LIMIT 5`,
                );
                sampleData['categories'] = categories;
            } catch {
                sampleData['categories'] = [];
            }

            // Sample products
            try {
                const products = await this.dataSource.query(
                    `SELECT id, name, sku, price FROM "product" LIMIT 5`,
                );
                sampleData['products'] = products;
            } catch {
                sampleData['products'] = [];
            }

            // Sample users
            try {
                const users = await this.dataSource.query(
                    `SELECT id, email, full_name FROM "user" LIMIT 5`,
                );
                sampleData['users'] = users;
            } catch {
                sampleData['users'] = [];
            }

            const options = this.dataSource.options as any;
            return {
                ...stats,
                sampleData,
                connection: {
                    host: options.host || 'localhost',
                    port: options.port || 'unknown',
                    database: options.database,
                    type: options.type,
                },
                note: 'Database schema appears to be not yet initialized. Run migrations first.',
            };
        } catch (error) {
            this.logger.error('Database analysis failed:', error);
            throw error;
        }
    }

    async syncDatabase(): Promise<any> {
        try {
            this.logger.log('Starting database schema synchronization...');
            await this.dataSource.synchronize();
            this.logger.log('Database schema synchronized successfully');
            return {
                success: true,
                message: 'Database schema synchronized',
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            this.logger.error('Database sync failed:', error);
            throw error;
        }
    }

    async listAllTables(): Promise<any> {
        try {
            const result = await this.dataSource.query(`
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name
            `);
            return {
                tables: result.map(r => r.table_name),
                count: result.length,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            this.logger.error('Failed to list tables:', error);
            throw error;
        }
    }
}

