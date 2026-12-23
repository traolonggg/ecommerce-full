import { registerAs } from '@nestjs/config';

export const DATABASE_CONFIG = 'database';

export default registerAs(DATABASE_CONFIG, () => ({
    type: 'postgres' as const,
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'password',
    database: process.env.DB_NAME ?? 'ecommerce',
    synchronize: String(process.env.DB_SYNCHRONIZE).toLowerCase() === 'true',
    ssl:
        String(process.env.DB_SSL).toLowerCase() === 'true'
            ? { rejectUnauthorized: false }
            : undefined,
    extra: {
        max: parseInt(process.env.DB_POOL_MAX ?? '10', 10),
        min: parseInt(process.env.DB_POOL_MIN ?? '2', 10),
        connectionTimeoutMillis: parseInt(
            process.env.DB_POOL_CONNECTION_TIMEOUT_MS ?? '5000',
            10,
        ),
        idleTimeoutMillis: parseInt(
            process.env.DB_POOL_IDLE_TIMEOUT_MS ?? '30000',
            10,
        ),
    },
}));
