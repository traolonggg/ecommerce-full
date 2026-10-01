import { createHmac, timingSafeEqual } from 'crypto';

export function verifyBetterAuthSessionCookie(
    rawCookieValue: string,
    secret: string,
): string | null {
    if (!rawCookieValue || !secret) return null;
    let decoded: string;
    try {
        decoded = decodeURIComponent(rawCookieValue);
    } catch {
        decoded = rawCookieValue;
    }
    const lastDot = decoded.lastIndexOf('.');
    if (lastDot < 1) return null;
    const value = decoded.slice(0, lastDot);
    const sigB64 = decoded.slice(lastDot + 1);
    if (sigB64.length !== 44 || !sigB64.endsWith('=')) return null;
    let sigBuf: Buffer;
    try {
        sigBuf = Buffer.from(sigB64, 'base64');
    } catch {
        return null;
    }
    const expected = createHmac('sha256', secret)
        .update(value, 'utf8')
        .digest();

    if (
        sigBuf.length !== expected.length ||
        !timingSafeEqual(sigBuf, expected)
    ) {
        return null;
    }
    return value;
}
