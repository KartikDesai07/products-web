import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  readUserToken,
  sessionSecret,
} from "@/lib/admin-auth";
import { isDbConfigured } from "@/lib/db";
import { authenticateSession } from "@/lib/repos/users";
import { can, type Permission } from "@/lib/rbac";
import type { Authed } from "@/lib/admin/types";

/** Uniform response envelope — house style across every API. */
export function ok<T>(data: T, status = 200): Response {
  return Response.json({ success: true, data }, { status });
}

export function fail(error: string, status: number): Response {
  return Response.json({ success: false, error }, { status });
}

/** Parse JSON body defensively; returns null on malformed input. */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return (await request.json()) as unknown;
  } catch {
    return null;
  }
}

/** Authenticate the caller against the signed cookie + live user (epoch/status). */
export async function requireAuth(): Promise<Authed | Response> {
  if (!isSessionConfigured() || !isDbConfigured()) return fail("admin-not-configured", 503);
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const claims = await readUserToken(sessionSecret(), token);
  if (!claims) return fail("unauthorized", 401);
  const authed = await authenticateSession(claims.userId, claims.epoch);
  if (!authed) return fail("unauthorized", 401);
  return authed;
}

/** Authenticate + require a specific permission (BFLA defense — every handler). */
export async function requirePermission(perm: Permission): Promise<Authed | Response> {
  const res = await requireAuth();
  if (res instanceof Response) return res;
  if (!can(res.user.role, perm)) return fail("forbidden", 403);
  return res;
}

/** Permission + block mutations until a forced password change is done. */
export async function requireMutableSession(perm: Permission): Promise<Authed | Response> {
  const res = await requirePermission(perm);
  if (res instanceof Response) return res;
  if (res.mustChangePassword) return fail("must-change-password", 403);
  return res;
}

/**
 * Cheap CSRF defense-in-depth for state-changing admin calls: with a
 * sameSite=lax cookie a cross-site JSON POST is already blocked, but if the
 * browser sends an Origin header it must match the request host.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // same-origin fetches may omit Origin on GET; POSTs from browsers include it
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** 24-char hex ObjectId shape (validated before hitting the DB). */
export function isObjectIdString(value: string): boolean {
  return /^[a-f0-9]{24}$/.test(value);
}
