import { Logger } from '@nestjs/common';

const logger = new Logger('EmailSafeWrapper');

/**
 * Wraps an email-sending operation so that a failure is logged but never
 * propagates to the caller. Every business call site that sends a
 * transactional email (verification, password reset, order confirmation,
 * payment invoice) should call `fn` through this wrapper so that an email
 * provider outage never fails the surrounding business transaction.
 *
 * Validates: Requirements 2.3, 2.4
 */
export async function sendEmailSafely(
    fn: () => Promise<void>,
    context: Record<string, unknown> = {},
): Promise<void> {
    try {
        await fn();
    } catch (error) {
        try {
            logger.error({
                msg: 'email.sendSafely.failed',
                ...context,
                error: extractErrorMessage(error),
            });
        } catch {
            // Logging must never become a new source of a thrown/rejected
            // error for the business operation surrounding the email send.
        }
    }
}

/**
 * Safely extracts a loggable message from an unknown thrown/rejected value.
 * Error-sending services are not guaranteed to reject with an `Error`
 * instance (they may reject/throw `null`, `undefined`, a string, or a
 * plain object), so this must not assume `.message` exists or that
 * accessing it is safe.
 */
function extractErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    if (typeof error === 'string') {
        return error;
    }
    if (error === null || error === undefined) {
        return String(error);
    }
    try {
        return JSON.stringify(error);
    } catch {
        return String(error);
    }
}
