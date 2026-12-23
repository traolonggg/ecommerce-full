import * as path from 'path';
import * as dotenv from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';

// Mirrors the envFilePath precedence used by ConfigModule in src/app.module.ts
// so the TypeORM CLI resolves the same database credentials as the app.
dotenv.config({
    path: path.resolve(
        process.cwd(),
        process.env.NODE_ENV === 'production' ? '.env.prod' : '.env.dev',
    ),
});
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const dataSourceOptions: DataSourceOptions = {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'password',
    database: process.env.DB_NAME ?? 'ecommerce',
    entities: [path.join(__dirname, '..', 'app', '**', '*.entity.{ts,js}')],
    migrations: [path.join(__dirname, 'migrations', '*.{ts,js}')],
    // This DataSource is used exclusively by the TypeORM CLI to generate and
    // run migrations. Runtime schema sync is controlled separately by
    // TypeOrmConfigService (src/config/database/typeorm-config.service.ts)
    // and is intentionally left untouched by this file.
    synchronize: false,
    migrationsTableName: 'typeorm_migrations',
};

const dataSource = new DataSource(dataSourceOptions);

export default dataSource;
