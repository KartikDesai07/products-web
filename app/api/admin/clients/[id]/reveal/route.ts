import { z } from "zod";
import {
  fail,
  isObjectIdString,
  ok,
  readJson,
  requireMutableSession,
  sameOrigin,
} from "@/lib/api-utils";
import { revealCredential } from "@/lib/repos/clients";
import { audit } from "@/lib/repos/audit";
import { clientKey, rateLimitAllows } from "@/lib/rate-limit";
import { VaultError } from "@/lib/vault";

/**
 * The ONLY path where a credential value is decrypted. Authenticated,
 * same-origin, rate-limited, and never cached.
 */
const REVEALS_PER_MIN = 10;
const WINDOW_MS = 60_000;

const revealSchema = z.object({
  credentialId: z.string(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMutableSession("clients:reveal");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);
  if (
    !rateLimitAllows(clientKey(request, "reveal"), REVEALS_PER_MIN, WINDOW_MS)
  ) {
    return fail("rate-limited", 429);
  }

  const { id } = await context.params;
  const body = await readJson(request);
  const parsed = revealSchema.safeParse(body);
  if (
    !parsed.success ||
    !isObjectIdString(id) ||
    !isObjectIdString(parsed.data.credentialId)
  ) {
    return fail("bad-id", 400);
  }

  try {
    const revealed = await revealCredential(id, parsed.data.credentialId);
    if (!revealed) return fail("not-found", 404);
    await audit("credential.reveal", `${id}/${parsed.data.credentialId}`, request, {
      userId: auth.user.id,
      email: auth.user.email,
    });
    const res = ok(revealed);
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (err) {
    if (err instanceof VaultError) return fail("vault-error", 503);
    return fail("server-error", 500);
  }
}
