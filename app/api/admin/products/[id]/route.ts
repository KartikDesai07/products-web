import { z } from "zod";
import {
  fail,
  isObjectIdString,
  ok,
  readJson,
  requireMutableSession,
  sameOrigin,
} from "@/lib/api-utils";
import { updateProduct } from "@/lib/repos/products";

const patchSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    websiteUrl: z
      .string()
      .trim()
      .regex(/^https?:\/\/.{3,290}$/)
      .optional(),
    active: z.boolean().optional(),
    rotateKey: z.boolean().optional(),
  })
  .refine((p) => Object.keys(p).length > 0, "empty patch");

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMutableSession("products:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  if (!isObjectIdString(id)) return fail("bad-id", 400);

  const body = await readJson(request);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    const updated = await updateProduct(id, parsed.data);
    if (!updated) return fail("not-found", 404);
    return ok(updated);
  } catch {
    return fail("server-error", 500);
  }
}
