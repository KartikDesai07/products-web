import { z } from "zod";
import {
  fail,
  ok,
  readJson,
  requireMutableSession,
  requirePermission,
  sameOrigin,
} from "@/lib/api-utils";
import {
  createProduct,
  ensureDefaultProduct,
  listProducts,
} from "@/lib/repos/products";

const createSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]{2,40}$/, "lowercase slug, 2-40 chars"),
  name: z.string().trim().min(2).max(80),
  websiteUrl: z.string().trim().regex(/^https?:\/\/.{3,290}$/, "http(s) URL"),
});

export async function GET() {
  const auth = await requirePermission("products:read");
  if (auth instanceof Response) return auth;
  try {
    await ensureDefaultProduct();
    return ok(await listProducts());
  } catch {
    return fail("server-error", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireMutableSession("products:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = await readJson(request);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    const result = await createProduct(parsed.data);
    if (result === "duplicate-key") return fail("duplicate-key", 400);
    return ok(result, 201);
  } catch {
    return fail("server-error", 500);
  }
}
