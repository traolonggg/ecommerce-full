import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(
    app: NestExpressApplication,
    config: ConfigService,
): void {
    const isDev = config.get('NODE_ENV') !== 'production';
    if (!isDev) {
        return;
    }

    const swaggerConfig = new DocumentBuilder()
        .setTitle('Ecommerce API')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
}
