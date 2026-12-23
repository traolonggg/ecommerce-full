import * as fc from 'fast-check';
import { sendEmailSafely } from './email-safe.wrapper';

/**
 * Property 1: Lỗi gửi email không làm hỏng giao dịch nghiệp vụ.
 *
 * Với mọi điểm gọi gửi email trong nghiệp vụ và với mọi kiểu lỗi mà Dịch vụ
 * gửi email có thể trả về, thao tác nghiệp vụ bao quanh lệnh gửi email đó
 * luôn hoàn tất thành công và không ném lỗi ra ngoài `sendEmailSafely`.
 *
 * Validates: Requirements 2.4
 */
describe('sendEmailSafely - Property 1 (email failures never escape)', () => {
    /**
     * Arbitrary describing a "failure mode" for the inner `fn()` passed to
     * `sendEmailSafely`. Each mode builds a function with a different way
     * of failing (or succeeding), covering:
     * - synchronous throw of a generic Error
     * - synchronous throw of a non-Error value (string / plain object)
     * - asynchronous rejection with a generic Error
     * - asynchronous rejection with a non-Error value
     * - normal resolution (no failure at all)
     */
    const failureModeArbitrary = fc.oneof(
        // Throws a generic Error synchronously with an arbitrary message.
        fc.string().map(
            (message) =>
                (): Promise<void> => {
                    throw new Error(message);
                },
        ),
        // Throws a non-Error value synchronously (string).
        fc.string().map(
            (value) =>
                (): Promise<void> => {
                    throw value;
                },
        ),
        // Throws a non-Error value synchronously (plain object).
        fc.object().map(
            (value) =>
                (): Promise<void> => {
                    throw value;
                },
        ),
        // Rejects asynchronously with a generic Error.
        fc.string().map(
            (message) => async (): Promise<void> => {
                await Promise.resolve();
                throw new Error(message);
            },
        ),
        // Rejects asynchronously with a non-Error value.
        fc.anything().map(
            (value) => async (): Promise<void> => {
                return Promise.reject(value);
            },
        ),
        // Resolves normally - the "no failure" case.
        fc.constant(async (): Promise<void> => {
            await Promise.resolve();
        }),
    );

    it('always resolves regardless of how fn() fails or succeeds', async () => {
        await fc.assert(
            fc.asyncProperty(failureModeArbitrary, async (fn) => {
                await expect(sendEmailSafely(fn, {})).resolves.toBeUndefined();
            }),
            { numRuns: 100 },
        );
    });

    /**
     * Arbitrary describing an arbitrary `context` object: varying keys,
     * varying value shapes (including nested objects, arrays, undefined,
     * and primitives), and varying size. This exercises the logging call
     * inside `sendEmailSafely` itself, to ensure an unusual context shape
     * never becomes a new source of a thrown/rejected error.
     */
    const contextArbitrary: fc.Arbitrary<Record<string, unknown>> =
        fc.dictionary(fc.string(), fc.anything());

    it('always resolves regardless of context shape and failure mode', async () => {
        await fc.assert(
            fc.asyncProperty(
                failureModeArbitrary,
                contextArbitrary,
                async (fn, context) => {
                    await expect(
                        sendEmailSafely(fn, context),
                    ).resolves.toBeUndefined();
                },
            ),
            { numRuns: 100 },
        );
    });
});
