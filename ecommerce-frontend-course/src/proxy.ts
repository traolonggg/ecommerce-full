import { NextRequest, NextResponse } from "next/server";
import { hasBetterAuthSessionCookie } from "@/lib/auth/session-cookie";

// Protected routes that require authentication
const PROTECTED_ROUTES = [
  "/admin",
  "/product/account",
  "/product/payment",
  "/product/order-status",
];
const AUTH_ROUTES = ["/auth/signin", "/auth/signup", "/auth/forgot-password"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedRoute = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route),
  );

  const hasSession = hasBetterAuthSessionCookie(request);

  if (isProtectedRoute && !hasSession) {
    const signInUrl = new URL("/auth/signin", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (AUTH_ROUTES.some((r) => pathname.startsWith(r)) && hasSession) {
    return NextResponse.redirect(new URL("/product/catalog", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};
