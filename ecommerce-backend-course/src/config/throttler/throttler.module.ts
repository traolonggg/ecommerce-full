import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ConfigModule, ConfigService } from '@nestjs/config';
import throttlerConfig, { THROTTLER_CONFIG } from './throttler.config';

@Module({
    imports: [
        ThrottlerModule.forRootAsync({
            imports: [ConfigModule.forFeature(throttlerConfig)],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const cfg = config.getOrThrow<{
                    ttlMs: number;
                    limit: number;
                }>(THROTTLER_CONFIG);
                return {
                    throttlers: [
                        {
                            name: 'default',
                            ttl: cfg.ttlMs,
                            limit: cfg.limit,
                        },
                    ],
                };
            },
        }),
    ],
    exports: [ThrottlerModule],
})
export class AppThrottlerModule {}
