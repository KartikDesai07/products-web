import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  makeUserToken,
  sessionSecret,
  SESSION_TTL_MS,
} from "@/lib/admin-auth";
import { isDbConfigured } from "@/lib/db";
import { requireAuth, sameOrigin } from "@/lib/api-utils";
import { clientKey, rateLimitAllows } from "@/lib/rate-limit";
import { ensureBootstrapOwner } from "@/lib/bootstrap";
import { verifyLogin } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

const MAX_LEN = 200;
const LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60_000;

export async function POST(request: Request) {
  if (!rateLimitAllows(clientKey(request, "login"), LOGIN_ATTEMPTS, LOGIN_WINDOW_MS)) {
    return Response.json(
      { success: false, error: "Bahut saare tries — 15 minute baad aana" },
      { status: 429 }
    );
  }
  if (!isDbConfigured() || !isSessionConfigured()) {
    return Response.json(
      { success: false, error: "Server setup adhoora — MONGODB_URI, OWNER_EMAIL aur ADMIN_PASSWORD set karo" },
      { status: 503 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return Response.json({ success: false, error: "Invalid request body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || email.length > MAX_LEN || !password || password.length > MAX_LEN) {
    return Response.json({ success: false, error: "Email aur password dono chahiye" }, { status: 400 });
  }

  await ensureBootstrapOwner();
  const result = await verifyLogin(email, password);
  if (!result.ok) {
    await audit(result.locked ? "user.locked" : "user.login_failed", email, request);
    return Response.json(
      { success: false, error: "Galat email ya password" },
      { status: 401 }
    );
  }

  const token = await makeUserToken(sessionSecret(), result.user.id, result.user.sessionEpoch);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  await audit("user.login", email, request, { userId: result.user.id, email });
  return Response.json({ success: true, data: { mustChangePassword: result.user.mustChangePassword } });
}

/** Logout. */
export async function DELETE(request: Request) {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) {
    return Response.json({ success: false, error: "bad-origin" }, { status: 403 });
  }
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  return Response.json({ success: true, data: { loggedOut: true } });
}
