import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { i18nValidationErrorFactory } from 'nestjs-i18n';
import * as cookieParser from 'cookie-parser';
import { APP_CONFIG } from '../config/app/app.config';
import { Logger } from 'nestjs-pino';

export function setupApp(
    app: NestExpressApplication,
    config: ConfigService,
): void {
    app.use(cookieParser());

    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

    const appCfg = config.getOrThrow<{ corsOrigins: string[] }>(APP_CONFIG);
    const allowlist = appCfg.corsOrigins;

    const logger = app.get(Logger);
    logger.log(`CORS: ${allowlist.length} allowed origin(s)`);
    allowlist.forEach((o) => logger.log(`  • ${o}`));

    app.enableCors({
        origin: (requestOrigin, callback) => {
            if (!requestOrigin) {
                callback(null, true);
                return;
            }
            if (allowlist.includes(requestOrigin)) {
                callback(null, true);
                return;
            }
            logger.warn(
                `CORS: blocked request from origin "${requestOrigin}" (not in allowlist)`,
            );
            callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: [
            'Content-Type',
            'Authorization',
            'Accept',
            'Accept-Language',
            'X-Requested-With',
            'Cookie',
        ],
    });

    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            transformOptions: { enableImplicitConversion: true },
            whitelist: true,
            forbidNonWhitelisted: true,
            exceptionFactory: i18nValidationErrorFactory,
        }),
    );

    app.enableShutdownHooks();
}
