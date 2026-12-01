import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "admin_session";
const LOGIN_PATH = "/admin/login";
const PUBLIC_ADMIN_PATHS = new Set([
  LOGIN_PATH,
  "/admin/forgot-password",
  "/admin/reset-password",
]);

function getKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  return new TextEncoder().encode(secret);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  // Login and password-reset routes must be reachable without an active session.
  const pathname = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (token) {
    try {
      await jwtVerify(token, getKey(), { algorithms: ["HS256"] });
      return NextResponse.next();
    } catch {
      // Expired or tampered token — fall through to redirect.
    }
  }

  const loginUrl = new URL(LOGIN_PATH, request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*"],
};
