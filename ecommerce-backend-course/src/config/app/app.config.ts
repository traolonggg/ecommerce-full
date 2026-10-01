import { registerAs } from '@nestjs/config';

export const APP_CONFIG = 'app';

export default registerAs(APP_CONFIG, () => ({
    port: parseInt(process.env.PORT ?? '8080', 10),
    env: process.env.NODE_ENV ?? 'development',
    authSecret: process.env.BETTER_AUTH_SECRET,
    authUrl: process.env.BETTER_AUTH_URL,
    corsOrigins: [
        process.env.CLIENT_URL,
        process.env.NEXT_PUBLIC_APP_URL,
        process.env.BETTER_AUTH_URL,
        process.env.BETTER_AUTH_TRUSTED_ORIGINS,
        process.env.LANDING_PAGE_URL,
        process.env.ADMIN_PANEL_URL,
        process.env.CORS_OTHER_ORIGINS,
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:3002',
    ]
        .flatMap((v) => (v ? v.split(',') : []))
        .map((v) => v.trim())
        .filter(Boolean),
}));
