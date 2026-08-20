import {
  fail,
  ok,
  readJson,
  requireMutableSession,
  requirePermission,
  sameOrigin,
} from "@/lib/api-utils";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/admin/types";
import { type AdminLeadInput, LEAD_PRODUCT_KEY_RE, validateAdminLead } from "@/lib/leads";
import { adminCreateLead, listLeads } from "@/lib/repos/leads";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  const auth = await requirePermission("leads:read");
  if (auth instanceof Response) return auth;

  const params = new URL(request.url).searchParams;
  const productKey = params.get("productKey") ?? undefined;
  const status = params.get("status") ?? undefined;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const q = params.get("q") ?? undefined;
  const page = Number(params.get("page") ?? "1");

  if (productKey && !LEAD_PRODUCT_KEY_RE.test(productKey)) return fail("bad-filter", 400);
  if (status && !LEAD_STATUSES.includes(status as LeadStatus))
    return fail("bad-filter", 400);
  if (from && !DATE_RE.test(from)) return fail("bad-filter", 400);
  if (to && !DATE_RE.test(to)) return fail("bad-filter", 400);
  if (!Number.isInteger(page) || page < 1 || page > 10_000)
    return fail("bad-filter", 400);

  try {
    return ok(
      await listLeads({
        productKey,
        status: status as LeadStatus | undefined,
        from,
        to,
        q: q?.slice(0, 60),
        page,
      })
    );
  } catch {
    return fail("server-error", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireMutableSession("leads:write");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = await readJson(request);
  const { lead } = validateAdminLead(
    (body ?? {}) as Partial<Record<keyof AdminLeadInput, unknown>>
  );
  if (!lead) return fail("validation-failed", 400);

  try {
    return ok(await adminCreateLead(lead), 201);
  } catch {
    return fail("server-error", 500);
  }
}
