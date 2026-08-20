import { cookies } from "next/headers";
import { ADMIN_COOKIE, makeUserToken, sessionSecret, SESSION_TTL_MS } from "@/lib/admin-auth";
import { fail, ok, readJson, requireAuth, sameOrigin } from "@/lib/api-utils";
import { changeOwnPassword } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = (await readJson(request)) as { currentPassword?: unknown; newPassword?: unknown } | null;
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!currentPassword || !newPassword) return fail("invalid", 400);

  const result = await changeOwnPassword(auth.user.id, currentPassword, newPassword);
  if (!result.ok) {
    const status = result.reason === "wrong-current" ? 401 : 400;
    return fail(result.reason, status);
  }

  // Epoch was bumped — refresh THIS session's cookie so the user isn't logged out.
  const token = await makeUserToken(sessionSecret(), auth.user.id, result.sessionEpoch);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  await audit("user.password_change", auth.user.email, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ changed: true });
}
