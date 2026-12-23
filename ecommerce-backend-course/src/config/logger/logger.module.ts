import { randomUUID } from 'crypto';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';

@Module({
    imports: [
        LoggerModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const isDev = config.get('NODE_ENV') === 'development';
                return {
                    pinoHttp: {
                        level: isDev ? 'debug' : 'info',
                        transport: isDev
                            ? {
                                  target: 'pino-pretty',
                                  options: {
                                      singleLine: true,
                                      translateTime: 'SYS:standard',
                                      ignore: 'pid,hostname',
                                  },
                              }
                            : undefined,
                        genReqId: (req, res) => {
                            const existing = req.headers['x-request-id'];
                            const id = existing ?? randomUUID();
                            res.setHeader('x-request-id', id as string);
                            return id;
                        },
                        serializers: {
                            req: (req: any) => {
                                req.body = req.raw.body;
                                return req;
                            },
                        },
                        redact: {
                            paths: [
                                'req.headers.authorization',
                                'req.headers.cookie',
                                'req.body.password',
                                'req.body.currentPassword',
                                'req.body.newPassword',
                                'req.body.confirmPassword',
                                'res.headers["set-cookie"]',
                                '*.password',
                                '*.token',
                                '*.accessToken',
                                '*.refreshToken',
                                '*.sessionToken',
                            ],
                            censor: '[REDACTED]',
                        },
                        customProps: (req: any) => ({
                            userId: req.user?.id,
                        }),
                    },
                };
            },
        }),
    ],
    exports: [LoggerModule],
})
export class PinoLoggerModule {}
