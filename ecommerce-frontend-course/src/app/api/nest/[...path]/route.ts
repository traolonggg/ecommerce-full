import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth/auth';
import { getPublicApiV1Base } from '@/lib/api/api-url';
import {
  GUEST_SESSION_COOKIE_NAME,
  guestSessionCookieOptions,
  parseGuestTokenFromSetCookie,
} from '@/lib/auth/guest-session-cookie';

const FORWARDED_HEADERS = ['content-type', 'accept', 'accept-language'];

async function getSessionToken(): Promise<string> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.session?.token ?? '';
  } catch {
    return '';
  }
}

function buildNestUrl(path: string[], request: NextRequest): URL {
  const base = getPublicApiV1Base();
  const nestPath = path.join('/');
  const url = new URL(`${base}/${nestPath}`);
  request.nextUrl.searchParams.forEach((value, key) => {
    url.searchParams.set(key, value);
  });
  return url;
}

function applyAuthHeaders(
  proxyHeaders: Record<string, string>,
  sessionToken: string,
  guestToken: string | undefined,
): void {
  if (sessionToken) {
    proxyHeaders.Authorization = `Bearer ${sessionToken}`;
    return;
  }
  if (guestToken) {
    proxyHeaders.Authorization = `Bearer ${guestToken}`;
  }
}

function mirrorGuestSessionCookie(
  nestResponse: Response,
  nextResponse: NextResponse,
): void {
  const rawCookies =
    typeof nestResponse.headers.getSetCookie === 'function'
      ? nestResponse.headers.getSetCookie()
      : [];

  if (rawCookies.length === 0) {
    const single = nestResponse.headers.get('set-cookie');
    if (single) rawCookies.push(single);
  }

  for (const raw of rawCookies) {
    const guestToken = parseGuestTokenFromSetCookie(raw);
    if (guestToken) {
      nextResponse.cookies.set(
        GUEST_SESSION_COOKIE_NAME,
        guestToken,
        guestSessionCookieOptions(),
      );
      break;
    }
  }
}

async function proxyToNest(request: NextRequest, path: string[]) {
  const sessionToken = await getSessionToken();
  const guestToken = request.cookies.get(GUEST_SESSION_COOKIE_NAME)?.value;
  const nestUrl = buildNestUrl(path, request);

  const proxyHeaders: Record<string, string> = {};
  FORWARDED_HEADERS.forEach((header) => {
    const value = request.headers.get(header);
    if (value) proxyHeaders[header] = value;
  });

  applyAuthHeaders(proxyHeaders, sessionToken, guestToken);

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.text() : undefined;

  const nestResponse = await fetch(nestUrl.toString(), {
    method: request.method,
    headers: proxyHeaders,
    body,
    credentials: 'include',
  });

  const responseBody = await nestResponse.text();
  const nextResponse = new NextResponse(responseBody, {
    status: nestResponse.status,
    headers: {
      'content-type':
        nestResponse.headers.get('content-type') ?? 'application/json',
    },
  });

  mirrorGuestSessionCookie(nestResponse, nextResponse);

  return nextResponse;
}

type RouteParams = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToNest(request, path);
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToNest(request, path);
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToNest(request, path);
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToNest(request, path);
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToNest(request, path);
}
