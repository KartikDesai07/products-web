import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  readUserToken,
  sessionSecret,
} from "@/lib/admin-auth";

/** Gate /admin and /api/admin behind the signed session cookie. */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const isLoginApi = pathname === "/api/admin/login";
  if (isLoginApi) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  const authed = isSessionConfigured()
    ? (await readUserToken(sessionSecret(), token)) !== null
    : false;

  // The proxy is a COARSE gate: it verifies signature+expiry only (no DB on the
  // edge), so it must not redirect an authed-looking cookie away from the login
  // page — a stale-epoch cookie (revoked at the DB layer) would otherwise bounce
  // between /admin and /admin/login forever. Let the login page render; the node
  // layer is the authority.
  if (!authed && !isLoginPage) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
