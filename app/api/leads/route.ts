import { promises as fs } from "fs";
import path from "path";
import { validateLead } from "@/lib/leads";
import { isDbConfigured } from "@/lib/db";
import { createOrRefreshLead } from "@/lib/repos/leads";
import {
  DEFAULT_PRODUCT_KEY,
  ensureDefaultProduct,
  findActiveProductByIngestKey,
} from "@/lib/repos/products";
import { clientKey, rateLimitAllows } from "@/lib/rate-limit";
import {
  emailDomainDeliverable,
  honeypotTripped,
  turnstileEnabled,
  verifyTurnstile,
} from "@/lib/lead-guard";
import { fail, ok, readJson } from "@/lib/api-utils";

/**
 * Public lead intake for EVERY product site. Same-origin forms omit the
 * ingest key and land on the default product; other product sites POST
 * cross-origin with their x-product-key (from the admin panel).
 * If MongoDB isn't configured yet, leads fall back to an NDJSON file so the
 * public site never drops a lead.
 */
const LIMIT_PER_MIN = 10;
const WINDOW_MS = 60_000;
const SOURCE_RE = /^\/[a-zA-Z0-9\-_/[\]]{0,180}$/;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
// Same phone can't re-submit to the same product within this window.
const DEDUPE_WINDOW_MS = 24 * 60 * 60 * 1000;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-product-key",
};

function withCors(res: Response): Response {
  for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
  return res;
}

export function OPTIONS() {
  return withCors(new Response(null, { status: 204 }));
}

let defaultProductEnsured = false;

async function resolveProductKey(request: Request): Promise<string | null> {
  const ingestKey = request.headers.get("x-product-key");
  if (!ingestKey) {
    if (!defaultProductEnsured) {
      await ensureDefaultProduct();
      defaultProductEnsured = true;
    }
    return DEFAULT_PRODUCT_KEY;
  }
  const product = await findActiveProductByIngestKey(ingestKey);
  return product?.key ?? null;
}

async function saveToFile(record: Record<string, unknown>): Promise<void> {
  const dir = path.join(process.cwd(), "data");
  const file = path.join(dir, "leads.ndjson");
  await fs.mkdir(dir, { recursive: true });
  const size = await fs
    .stat(file)
    .then((s) => s.size)
    .catch(() => 0);
  if (size >= MAX_FILE_BYTES) throw new Error("leads-file-full");
  await fs.appendFile(file, JSON.stringify(record) + "\n", "utf8");
}

export async function POST(request: Request) {
  if (!rateLimitAllows(clientKey(request, "leads"), LIMIT_PER_MIN, WINDOW_MS)) {
    return withCors(fail("rate-limited", 429));
  }

  const body = await readJson(request);
  if (body === null || typeof body !== "object") {
    return withCors(fail("bad-body", 400));
  }
  const raw = body as Record<string, unknown>;

  // Honeypot: a hidden field only bots fill. Return a clean success so the
  // bot gets no signal that it was caught, but store nothing.
  if (honeypotTripped(raw)) return withCors(ok({ received: true }));

  // Turnstile (opt-in): the only layer effective against a direct API caller.
  if (turnstileEnabled()) {
    const okToken = await verifyTurnstile(
      raw.turnstileToken,
      clientKey(request, "").split(":")[1] ?? ""
    );
    if (!okToken) return withCors(fail("captcha-failed", 403));
  }

  const { errors, lead } = validateLead(raw);
  if (!lead) {
    return withCors(
      Response.json(
        { success: false, error: "validation-failed", fields: errors },
        { status: 400 }
      )
    );
  }

  // Best-effort deliverability of the email domain (fail-open on DNS trouble).
  if (!(await emailDomainDeliverable(lead.email))) {
    return withCors(
      Response.json(
        { success: false, error: "validation-failed", fields: { email: "format" } },
        { status: 400 }
      )
    );
  }

  const sourcePath =
    typeof raw.sourcePath === "string" && SOURCE_RE.test(raw.sourcePath)
      ? raw.sourcePath
      : "";

  try {
    if (isDbConfigured()) {
      const productKey = await resolveProductKey(request);
      if (!productKey) return withCors(fail("unknown-product", 403));
      // Dedupe by refreshing a recent same-number lead (captures corrections,
      // avoids duplicate rows) rather than silently dropping the submission.
      await createOrRefreshLead(
        { ...lead, productKey, sourcePath },
        DEDUPE_WINDOW_MS
      );
    } else if (process.env.NODE_ENV === "production") {
      // Serverless filesystems are read-only — never pretend to save a lead
      // we would silently drop. Require the DB in production.
      return withCors(fail("db-not-configured", 503));
    } else {
      await saveToFile({
        ...lead,
        productKey: DEFAULT_PRODUCT_KEY,
        sourcePath,
        receivedAt: new Date().toISOString(),
      });
    }
  } catch {
    return withCors(fail("save-failed", 500));
  }

  return withCors(ok({ received: true }));
}
