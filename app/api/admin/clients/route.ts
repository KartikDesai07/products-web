import { z } from "zod";
import {
  fail,
  ok,
  readJson,
  requireMutableSession,
  requirePermission,
  sameOrigin,
} from "@/lib/api-utils";
import { createClient, listClients } from "@/lib/repos/clients";

const KEY_RE = /^[a-z0-9-]{2,40}$/;

const createSchema = z.object({
  productKey: z.string().regex(KEY_RE),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).default(""),
  email: z.string().trim().max(120).default(""),
  city: z.string().trim().max(120).default(""),
  notes: z.string().trim().max(2000).default(""),
});

export async function GET(request: Request) {
  const auth = await requirePermission("clients:read");
  if (auth instanceof Response) return auth;

  const productKey =
    new URL(request.url).searchParams.get("productKey") ?? undefined;
  if (productKey && !KEY_RE.test(productKey)) return fail("bad-filter", 400);

  try {
    return ok(await listClients(productKey));
  } catch {
    return fail("server-error", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireMutableSession("clients:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = await readJson(request);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    return ok(await createClient(parsed.data), 201);
  } catch {
    return fail("server-error", 500);
  }
}
