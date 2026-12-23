import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisService } from './services/redis.service';

/**
 * Shared Module
 * 
 * Global module providing shared services across the application.
 * Marked as @Global() so services are available without explicit imports.
 */
@Global()
@Module({
    imports: [ConfigModule],
    providers: [RedisService],
    exports: [RedisService],
})
export class SharedModule {}
