import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';
import { DATABASE_CONFIG } from './database.config';

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
    constructor(private readonly config: ConfigService) {}

    createTypeOrmOptions(): TypeOrmModuleOptions {
        const dbConfig =
            this.config.getOrThrow<TypeOrmModuleOptions>(DATABASE_CONFIG);
        const isDev = this.config.get('NODE_ENV') === 'development';
        return {
            ...dbConfig,
            autoLoadEntities: true,
            synchronize: isDev || (dbConfig.synchronize ?? false),
            logging: isDev ? ['error', 'warn', 'query'] : ['error'],
            migrationsRun: false,
        };
    }
}
