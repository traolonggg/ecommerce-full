/** Khớp `GUEST_SESSION_COOKIE_NAME` trên Nest backend */
export const GUEST_SESSION_COOKIE_NAME = 'ecommerce_guest_session';

const GUEST_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

export function guestSessionCookieOptions(): {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax' | 'none';
  maxAge: number;
  path: string;
} {
  const prod = process.env.NODE_ENV === 'production';
  const crossSiteCookies =
    process.env.BETTER_AUTH_SAMESITE_NONE === 'true' ||
    (process.env.BETTER_AUTH_URL || '').startsWith('https://');

  return {
    httpOnly: true,
    secure: prod,
    sameSite: prod && crossSiteCookies ? 'none' : 'lax',
    maxAge: GUEST_SESSION_MAX_AGE_SECONDS,
    path: '/',
  };
}

/** Trích token guest từ header Set-Cookie do Nest trả về */
export function parseGuestTokenFromSetCookie(setCookie: string): string | null {
  const prefix = `${GUEST_SESSION_COOKIE_NAME}=`;
  if (!setCookie.includes(prefix)) return null;
  const start = setCookie.indexOf(prefix) + prefix.length;
  const end = setCookie.indexOf(';', start);
  const raw = end === -1 ? setCookie.slice(start) : setCookie.slice(start, end);
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}
