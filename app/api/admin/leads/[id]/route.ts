import { z } from "zod";
import {
  fail,
  isObjectIdString,
  ok,
  readJson,
  requireMutableSession,
  sameOrigin,
} from "@/lib/api-utils";
import { LEAD_STATUSES } from "@/lib/admin/types";
import { EMAIL_RE, FIELD_MAX, MOBILE_RE, NAME_MIN, PINCODE_RE } from "@/lib/leads";
import { addLeadNote, updateLead, updateLeadStatus } from "@/lib/repos/leads";

const fieldsSchema = z.object({
  name: z.string().trim().min(NAME_MIN).max(FIELD_MAX).optional(),
  mobile: z
    .string()
    .transform((s) => s.replace(/[\s-]/g, ""))
    .refine((s) => MOBILE_RE.test(s))
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((s) => s === "" || (s.length <= FIELD_MAX && EMAIL_RE.test(s)))
    .optional(),
  city: z.string().trim().max(FIELD_MAX).optional(),
  pincode: z
    .string()
    .trim()
    .refine((s) => s === "" || PINCODE_RE.test(s))
    .optional(),
});

const patchSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    note: z.string().trim().min(1).max(500).optional(),
    fields: fieldsSchema.optional(),
  })
  .refine(
    (p) => p.status !== undefined || p.note !== undefined || p.fields !== undefined,
    "empty patch"
  );

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMutableSession("leads:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const { id } = await context.params;
  if (!isObjectIdString(id)) return fail("bad-id", 400);

  const body = await readJson(request);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail("validation-failed", 400);

  try {
    let updated = null;
    if (parsed.data.status) {
      updated = await updateLeadStatus(id, parsed.data.status);
    }
    if (parsed.data.note) {
      updated = await addLeadNote(id, parsed.data.note);
    }
    if (parsed.data.fields) {
      updated = await updateLead(id, parsed.data.fields);
    }
    if (!updated) return fail("not-found", 404);
    return ok(updated);
  } catch {
    return fail("server-error", 500);
  }
}
