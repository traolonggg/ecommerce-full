import type { NextRequest } from 'next/server';

/** Tên cookie session Better Auth (khớp backend request-session.util) */
const DEFAULT_SESSION_COOKIE_NAMES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
] as const;

const CHUNK_SUFFIXES = ['', '.0', '.1', '.2', '.3'] as const;

export function getBetterAuthSessionCookieNames(): string[] {
  const fromEnv = process.env.BETTER_AUTH_COOKIE_NAME?.trim();
  const names = new Set<string>(DEFAULT_SESSION_COOKIE_NAMES);
  if (fromEnv) names.add(fromEnv);
  return [...names];
}

/** Kiểm tra request có cookie session Better Auth (kể cả chunked / __Secure-) */
export function hasBetterAuthSessionCookie(request: NextRequest): boolean {
  for (const baseName of getBetterAuthSessionCookieNames()) {
    for (const suffix of CHUNK_SUFFIXES) {
      const value = request.cookies.get(`${baseName}${suffix}`)?.value;
      if (value) return true;
    }
  }
  return false;
}
