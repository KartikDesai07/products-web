import { z } from "zod";
import {
  fail,
  isObjectIdString,
  ok,
  readJson,
  requireMutableSession,
  sameOrigin,
} from "@/lib/api-utils";
import { addCredential, removeCredential } from "@/lib/repos/clients";
import { VaultError } from "@/lib/vault";

const addSchema = z.object({
  label: z.string().trim().min(1).max(80),
  username: z.string().trim().min(1).max(120),
  secret: z.string().min(1).max(500),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireMutableSession("clients:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  if (!isObjectIdString(id)) return fail("bad-id", 400);

  const body = await readJson(request);
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    const updated = await addCredential(id, parsed.data);
    if (!updated) return fail("not-found", 404);
    return ok(updated, 201);
  } catch (err) {
    if (err instanceof VaultError) return fail("vault-not-configured", 503);
    return fail("server-error", 500);
  }
}

export async function DELETE(request: Request, context: Ctx) {
  const auth = await requireMutableSession("clients:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  const credentialId =
    new URL(request.url).searchParams.get("credentialId") ?? "";
  if (!isObjectIdString(id) || !isObjectIdString(credentialId)) {
    return fail("bad-id", 400);
  }

  try {
    const updated = await removeCredential(id, credentialId);
    if (!updated) return fail("not-found", 404);
    return ok(updated);
  } catch {
    return fail("server-error", 500);
  }
}
