import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Redis Service
 * 
 * Provides a shared Redis client instance for the application.
 * Used for distributed locking, caching, and session management.
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(RedisService.name);
    private redis: Redis | null = null;

    constructor(private readonly configService: ConfigService) {}

    async onModuleInit(): Promise<void> {
        await this.initRedis();
    }

    async onModuleDestroy(): Promise<void> {
        if (this.redis) {
            await this.redis.quit();
            this.redis = null;
        }
    }

    private async initRedis(): Promise<void> {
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
            this.logger.warn(
                'Redis not configured. Distributed locking will not be available.',
            );
            return;
        }

        try {
            this.redis = redisUrl
                ? new Redis(redisUrl, {
                      lazyConnect: true,
                      maxRetriesPerRequest: 3,
                      retryStrategy: (times) => {
                          if (times > 3) return null;
                          return Math.min(times * 200, 2000);
                      },
                  })
                : new Redis({
                      host: redisHost,
                      port: redisPort,
                      password: redisPassword || undefined,
                      lazyConnect: true,
                      maxRetriesPerRequest: 3,
                      retryStrategy: (times) => {
                          if (times > 3) return null;
                          return Math.min(times * 200, 2000);
                      },
                  });

            this.redis.on('error', (err) => {
                this.logger.error(`Redis connection error: ${err.message}`);
            });

            this.redis.on('connect', () => {
                this.logger.log('Redis connected successfully');
            });

            await this.redis.connect();
        } catch (err) {
            this.redis = null;
            this.logger.error(`Redis initialization failed: ${err.message}`);
        }
    }

    /**
     * Get the Redis client instance
     * 
     * @returns Redis client or null if not initialized
     */
    getClient(): Redis | null {
        return this.redis;
    }

    /**
     * Check if Redis is available
     */
    isAvailable(): boolean {
        return this.redis !== null && this.redis.status === 'ready';
    }

    /**
     * Assert Redis is available, throw error if not
     */
    assertAvailable(): void {
        if (!this.isAvailable()) {
            throw new Error(
                'Redis is not available. Check REDIS_URL or REDIS_HOST/REDIS_PORT configuration.',
            );
        }
    }
}
