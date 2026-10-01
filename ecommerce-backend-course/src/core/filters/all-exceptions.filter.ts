import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { translateApiMessage } from '../../shared/helpers/api-i18n';
import {
    ApiErrorContext,
    buildApiErrorPayload,
    extractFromHttpExceptionBody,
    payloadFromUnknownException,
} from '../../shared/helpers/api-error-response';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        if (host.getType() !== 'http') {
            return;
        }

        const httpCtx = host.switchToHttp();
        const req = httpCtx.getRequest<Request>();
        const res = httpCtx.getResponse<Response>();

        const ctx: ApiErrorContext = {
            requestId: (req.headers['x-request-id'] as string) ?? '',
            path: req.url,
        };

        if (exception instanceof HttpException) {
            const statusCode = exception.getStatus();
            const raw = exception.getResponse();

            if (typeof raw === 'string') {
                res.status(statusCode).json(
                    buildApiErrorPayload(
                        statusCode,
                        translateApiMessage(raw),
                        undefined,
                        ctx,
                    ),
                );
                return;
            }

            const { message, error } = extractFromHttpExceptionBody(
                raw as Record<string, unknown>,
                exception.message,
            );

            res.status(statusCode).json(
                buildApiErrorPayload(
                    statusCode,
                    translateApiMessage(message),
                    error,
                    ctx,
                ),
            );
            return;
        }

        this.logger.error({
            msg: 'unhandled.exception',
            requestId: ctx.requestId,
            path: ctx.path,
            error:
                exception instanceof Error
                    ? exception.message
                    : 'Unknown exception',
            stack: exception instanceof Error ? exception.stack : undefined,
        });

        const payload = payloadFromUnknownException(exception, ctx);

        res.status(payload.statusCode).json(payload);
    }
}
