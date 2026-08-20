import { fail, ok, readJson, requireMutableSession, sameOrigin, isObjectIdString } from "@/lib/api-utils";
import { adminDeleteUser, adminResetPassword, adminSetRole, adminSetStatus, type UserOpError } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";
import type { AuditAction } from "@/lib/models/audit";

const STATUS_FOR: Record<UserOpError, number> = {
  "not-found": 404,
  "duplicate-email": 409,
  "last-owner": 409,
  "self-forbidden": 403,
  invalid: 400,
};

function isOpError(v: unknown): v is UserOpError {
  return typeof v === "string";
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);
  const { id } = await params;
  if (!isObjectIdString(id)) return fail("invalid", 400);

  const body = (await readJson(request)) as { action?: unknown; role?: unknown; status?: unknown } | null;
  const action = typeof body?.action === "string" ? body.action : "";

  if (action === "role") {
    const role = typeof body?.role === "string" ? body.role : "";
    const res = await adminSetRole(id, role, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    await audit("user.role_change", `${res.email}:${res.role}`, request, { userId: auth.user.id, email: auth.user.email });
    return ok(res);
  }
  if (action === "status") {
    const status = typeof body?.status === "string" ? body.status : "";
    const res = await adminSetStatus(id, status, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    const act: AuditAction = res.status === "disabled" ? "user.disable" : "user.enable";
    await audit(act, res.email, request, { userId: auth.user.id, email: auth.user.email });
    return ok(res);
  }
  if (action === "reset") {
    const res = await adminResetPassword(id, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    await audit("user.password_reset", res.user.email, request, { userId: auth.user.id, email: auth.user.email });
    return ok({ user: res.user, tempPassword: res.tempPassword });
  }
  return fail("invalid", 400);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);
  const { id } = await params;
  if (!isObjectIdString(id)) return fail("invalid", 400);

  const res = await adminDeleteUser(id, auth.user.id);
  if (typeof res === "string") return fail(res, STATUS_FOR[res]);
  await audit("user.delete", res.email, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ deleted: true });
}
