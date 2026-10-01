import { verifyBetterAuthSessionCookie } from './session-cookie.util';
import { GUEST_SESSION_COOKIE_NAME } from '../constants/guest-session-cookie';

export function extractGuestCookieToken(
    headers: Record<string, string | string[] | undefined>,
): string | undefined {
    const rawCookie = headers.cookie ?? headers.Cookie;
    const cookieHeader = Array.isArray(rawCookie) ? rawCookie[0] : rawCookie;
    if (!cookieHeader) return undefined;
    const parts = cookieHeader.split(';');
    for (const part of parts) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        if (k === GUEST_SESSION_COOKIE_NAME) {
            const val = part.slice(idx + 1).trim();
            try {
                return decodeURIComponent(val);
            } catch {
                return val;
            }
        }
    }
    return undefined;
}

const SESSION_COOKIE_NAMES = [
    'better-auth.session_token',
    '__Secure-better-auth.session_token',
];

export function extractBearerToken(
    headers: Record<string, string | string[] | undefined>,
): string | null {
    const raw = headers.authorization ?? headers.Authorization;
    const v = Array.isArray(raw) ? raw[0] : raw;
    if (!v || !v.toLowerCase().startsWith('bearer ')) return null;
    const t = v.slice(7).trim();
    if (!t) return null;
    try {
        return decodeURIComponent(t);
    } catch {
        return t;
    }
}

function cookieValue(header: string, name: string): string | null {
    const parts = header.split(';');
    for (const part of parts) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        if (k === name) {
            return part.slice(idx + 1).trim();
        }
    }
    return null;
}

/**
 * Lấy session token (khớp cột session.token) từ Bearer hoặc cookie đã ký.
 */
export function extractSessionTokenFromHeaders(
    headers: Record<string, string | string[] | undefined>,
    secret: string,
): string | null {
    if (!secret) return null;

    const bearer = extractBearerToken(headers);
    if (bearer) {
        if (!bearer.includes('.')) {
            return bearer;
        }
        const fromSigned = verifyBetterAuthSessionCookie(bearer, secret);
        if (fromSigned) return fromSigned;
    }

    const rawCookie = headers.cookie ?? headers.Cookie;
    const cookieHeader = Array.isArray(rawCookie) ? rawCookie[0] : rawCookie;
    if (cookieHeader) {
        for (const name of SESSION_COOKIE_NAMES) {
            const val = cookieValue(cookieHeader, name);
            if (val) {
                const decoded = verifyBetterAuthSessionCookie(val, secret);
                if (decoded) return decoded;
            }
        }

        const guestRaw = cookieValue(cookieHeader, GUEST_SESSION_COOKIE_NAME);
        if (guestRaw) {
            try {
                return decodeURIComponent(guestRaw);
            } catch {
                return guestRaw;
            }
        }
    }

    return null;
}
