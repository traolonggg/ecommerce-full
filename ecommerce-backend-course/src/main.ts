import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { setupApp } from './bootstrap/setup-app';
import { setupSwagger } from './bootstrap/setup-swagger';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
        bufferLogs: true,
    });

    app.useLogger(app.get(Logger));
    const logger = app.get(Logger);
    const config = app.get(ConfigService);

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
