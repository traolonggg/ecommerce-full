import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { setupApp } from './bootstrap/setup-app';
import { setupSwagger } from './bootstrap/setup-swagger';
import { ProductionConfigGuard } from './config/production-config.guard';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
        bufferLogs: true,
    });

    app.useLogger(app.get(Logger));
    const logger = app.get(Logger);
    const config = app.get(ConfigService);

    // Must run before `app.listen` so a missing production secret halts
    // startup with no open port. Throws `MissingProductionSecretsError`,
    // which propagates to the `bootstrap().catch(...)` handler below.
    ProductionConfigGuard.assert(config);

    // Separate check (not folded into `assert`): rejects a personal/free
    // email account (e.g. Gmail) as the production SMTP sender. Throws
    // `PersonalEmailProviderError`, which also propagates to the
    // `bootstrap().catch(...)` handler below.
    ProductionConfigGuard.assertEmailProviderIsNotPersonal(config);

    setupApp(app, config);
    setupSwagger(app, config);

    const port = config.get<number>('PORT', 8080);
    await app.listen(port);
    logger.log(`Application is running on port: ${port}`);
    logger.log(
        `Swagger documentation available at: http://localhost:${port}/docs`,
    );
}

bootstrap().catch((err) => {
    console.error('Bootstrap failed:', err);
    process.exit(1);
});
