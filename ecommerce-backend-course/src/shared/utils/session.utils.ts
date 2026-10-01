import { GUEST_SESSION_COOKIE_NAME } from '../constants/guest-session-cookie';

/** Token session khách (không dùng cookie Better Auth). */
export function extractGuestSessionToken(req: any): string | null {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) return null;

    const prefix = `${GUEST_SESSION_COOKIE_NAME}=`;
    const cookies = cookieHeader.split(';');
    const sessionCookie = cookies.find((cookie) =>
        cookie.trim().startsWith(prefix),
    );

    if (sessionCookie) {
        return sessionCookie.trim().slice(prefix.length);
    }
    return null;
}
