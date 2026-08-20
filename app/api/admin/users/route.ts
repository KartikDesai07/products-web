import { fail, ok, readJson, requireMutableSession, requirePermission, sameOrigin } from "@/lib/api-utils";
import { createUser, listUsers } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

export async function GET() {
  const auth = await requirePermission("users:read");
  if (auth instanceof Response) return auth;
  return ok(await listUsers());
}

export async function POST(request: Request) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = (await readJson(request)) as { email?: unknown; name?: unknown; role?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email : "";
  const name = typeof body?.name === "string" ? body.name : "";
  const role = typeof body?.role === "string" ? body.role : "";

  const result = await createUser({ email, name, role: role as never }, auth.user.id);
  if (!result.ok) {
    return fail(result.reason, result.reason === "duplicate-email" ? 409 : 400);
  }
  await audit("user.create", result.user.email, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ user: result.user, tempPassword: result.tempPassword }, 201);
}
