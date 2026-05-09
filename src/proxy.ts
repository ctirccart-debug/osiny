import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/token";

const publicPaths = ["/signin", "/api/auth/login"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  if (publicPaths.some((path) => pathname.startsWith(path))) return NextResponse.next();
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) return NextResponse.next();

  const token = request.cookies.get("session_token")?.value;

  const session = token
    ? await verifyAuthToken(token)
    : null;

  if (!session) return NextResponse.redirect(new URL("/signin", request.url));
  if (pathname.startsWith("/admin") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/search/:path*", "/account/:path*", "/admin/:path*", "/api/:path*"],
};
