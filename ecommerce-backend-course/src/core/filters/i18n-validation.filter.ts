import { Request } from 'express';
import { I18nValidationExceptionFilter } from 'nestjs-i18n';
import {
    ApiErrorContext,
    buildApiErrorPayload,
} from '../../shared/helpers/api-error-response';
import { translateApiMessage } from '../../shared/helpers/api-i18n';

export const appI18nValidationExceptionFilter =
    new I18nValidationExceptionFilter({
        detailedErrors: false,
        errorHttpStatusCode: 400,
        responseBodyFormatter: (host, exc, formattedErrors) => {
            const req = host.switchToHttp().getRequest<Request>();
            const ctx: ApiErrorContext = {
                requestId: (req.headers['x-request-id'] as string) ?? '',
                path: req.url,
            };
            const statusCode =
                typeof exc.getStatus === 'function' ? exc.getStatus() : 400;
            const messages = Array.isArray(formattedErrors)
                ? formattedErrors.map((m) =>
                      typeof m === 'string' ? m : JSON.stringify(m),
                  )
                : typeof formattedErrors === 'string'
                  ? [formattedErrors]
                  : formattedErrors == null
                    ? []
                    : [JSON.stringify(formattedErrors)];
            const translated = translateApiMessage(messages);
            return buildApiErrorPayload(statusCode, translated, undefined, ctx);
        },
    });
