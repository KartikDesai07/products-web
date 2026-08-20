import { redirect } from "next/navigation";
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
import type { Authed, SessionUser } from "@/lib/admin/types";

async function resolveAuthed(): Promise<Authed | null> {
  if (!isSessionConfigured() || !isDbConfigured()) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const claims = await readUserToken(sessionSecret(), token);
  if (!claims) return null;
  return authenticateSession(claims.userId, claims.epoch);
}

/** Resource-page gate: authenticate, force password change, then check permission. */
export async function requireUserPage(perm?: Permission): Promise<SessionUser> {
  const authed = await resolveAuthed();
  if (!authed) redirect("/admin/login");
  if (authed.mustChangePassword) redirect("/admin/account/password");
  if (perm && !can(authed.user.role, perm)) redirect("/admin");
  return authed.user;
}

/** Account-page gate: authenticate only — never redirects on mustChangePassword
 *  (that page IS where the change happens; redirecting would loop). */
export async function requireAccountPage(): Promise<Authed> {
  const authed = await resolveAuthed();
  if (!authed) redirect("/admin/login");
  return authed;
}
