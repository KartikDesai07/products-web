import { z } from "zod";
import {
  fail,
  isObjectIdString,
  ok,
  readJson,
  requireMutableSession,
  sameOrigin,
} from "@/lib/api-utils";
import { deleteClient, updateClient } from "@/lib/repos/clients";

const patchSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(20).optional(),
    email: z.string().trim().max(120).optional(),
    city: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(2000).optional(),
    active: z.boolean().optional(),
    productKey: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(),
  })
  .refine((p) => Object.keys(p).length > 0, "empty patch");

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireMutableSession("clients:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  if (!isObjectIdString(id)) return fail("bad-id", 400);

  const body = await readJson(request);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    const updated = await updateClient(id, parsed.data);
    if (!updated) return fail("not-found", 404);
    return ok(updated);
  } catch {
    return fail("server-error", 500);
  }
}

export async function DELETE(request: Request, context: Ctx) {
  const auth = await requireMutableSession("clients:delete");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  if (!isObjectIdString(id)) return fail("bad-id", 400);

  try {
    const deleted = await deleteClient(id);
    if (!deleted) return fail("not-found", 404);
    return ok({ deleted: true });
  } catch {
    return fail("server-error", 500);
  }
}
