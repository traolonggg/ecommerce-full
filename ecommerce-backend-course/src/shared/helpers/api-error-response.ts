import { HttpStatus } from '@nestjs/common';
import { translateApiMessage } from './api-i18n';

export type ApiErrorPayload = {
    success: false;
    statusCode: number;
    message: string;
    error?: string;
    requestId: string;
    timestamp: string;
    path: string;
};

export type ApiErrorContext = {
    requestId: string;
    path: string;
};

export function formatClientErrorMessage(message: string | string[]): string {
    if (Array.isArray(message)) {
        return message
            .map((m) =>
                String(m)
                    .trim()
                    .replace(/[.!?]+$/, ''),
            )
            .filter(Boolean)
            .join(' ');
    }
    return String(message);
}

export function buildApiErrorPayload(
    statusCode: number,
    message: string | string[],
    error: string | undefined,
    ctx: ApiErrorContext,
): ApiErrorPayload {
    const payload: ApiErrorPayload = {
        success: false,
        statusCode,
        message: formatClientErrorMessage(message),
        requestId: ctx.requestId,
        timestamp: new Date().toISOString(),
        path: ctx.path,
    };
    if (error !== undefined && error !== '') {
        payload.error = error;
    }
    return payload;
}

export function payloadFromUnknownException(
    exception: unknown,
    ctx: ApiErrorContext,
): ApiErrorPayload {
    const prod = process.env.NODE_ENV === 'production';
    if (exception instanceof Error) {
        const message = prod
            ? translateApiMessage('errors.common.internalServerError')
            : exception.message;
        return buildApiErrorPayload(
            HttpStatus.INTERNAL_SERVER_ERROR,
            message,
            'Internal Server Error',
            ctx,
        );
    }
    return buildApiErrorPayload(
        HttpStatus.INTERNAL_SERVER_ERROR,
        translateApiMessage('errors.common.internalServerError'),
        'Internal Server Error',
        ctx,
    );
}

type NestHttpErrorBody = {
    message?: string | string[];
    error?: string;
    statusCode?: number;
};

export function extractFromHttpExceptionBody(
    body: Record<string, unknown> | NestHttpErrorBody,
    fallbackMessage: string,
): { message: string | string[]; error?: string } {
    const b = body as NestHttpErrorBody;
    const message = b.message !== undefined ? b.message : fallbackMessage;
    const error =
        typeof b.error === 'string' && b.error !== '' ? b.error : undefined;
    return { message, error };
}
