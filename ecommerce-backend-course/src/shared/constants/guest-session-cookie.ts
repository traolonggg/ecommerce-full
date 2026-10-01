export const GUEST_SESSION_COOKIE_NAME = 'ecommerce_guest_session';

export function guestSessionCookieOptions(): {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax' | 'none';
    maxAge: number;
} {
    const prod = process.env.NODE_ENV === 'production';
    const crossSiteCookies =
        process.env.BETTER_AUTH_SAMESITE_NONE === 'true' ||
        (process.env.BETTER_AUTH_URL || '').startsWith('https://');
    return {
        httpOnly: true,
        secure: prod,
        sameSite: prod && crossSiteCookies ? 'none' : 'lax',
        maxAge: 12 * 60 * 60 * 1000,
    };
}
