import { promises as fs } from "fs";
import path from "path";
import { isDbConfigured } from "@/lib/db";
import { recordVisit } from "@/lib/repos/stats";
import { DEFAULT_PRODUCT_KEY } from "@/lib/repos/products";
import { clientKey, rateLimitAllows } from "@/lib/rate-limit";
import { fail, ok, readJson } from "@/lib/api-utils";

/**
 * Anonymous page-view beacon — no names, no IPs, just a browser-generated
 * visitor id. MongoDB-backed (auto-expiring after ~6 months); falls back to
 * a capped NDJSON file when the DB isn't configured yet.
 */
const PATH_RE = /^\/[a-zA-Z0-9\-_/[\]]{0,180}$/;
const VID_RE = /^[a-f0-9-]{8,40}$/;
const LANGS = new Set(["en", "hi"]);
const LIMIT_PER_MIN = 30;
const WINDOW_MS = 60_000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

async function saveToFile(record: Record<string, unknown>): Promise<void> {
  const dir = path.join(process.cwd(), "data");
  const file = path.join(dir, "visits.ndjson");
  await fs.mkdir(dir, { recursive: true });
  const size = await fs
    .stat(file)
    .then((s) => s.size)
    .catch(() => 0);
  if (size < MAX_FILE_BYTES) {
    await fs.appendFile(file, JSON.stringify(record) + "\n", "utf8");
  }
}

export async function POST(request: Request) {
  if (!rateLimitAllows(clientKey(request, "track"), LIMIT_PER_MIN, WINDOW_MS)) {
    return fail("rate-limited", 429);
  }

  const body = await readJson(request);
  if (body === null || typeof body !== "object") return fail("bad-body", 400);
  const raw = body as Record<string, unknown>;

  const page = typeof raw.path === "string" ? raw.path : "";
  const vid = typeof raw.vid === "string" ? raw.vid : "";
  const lang =
    typeof raw.lang === "string" && LANGS.has(raw.lang)
      ? (raw.lang as "en" | "hi")
      : "en";
  const ref = typeof raw.ref === "string" ? raw.ref.slice(0, 200) : "";

  if (!PATH_RE.test(page) || page.startsWith("/admin") || !VID_RE.test(vid)) {
    return fail("ignored", 400);
  }

  const ua = request.headers.get("user-agent") ?? "";
  const device: "mobile" | "desktop" = /Mobi|Android|iPhone/i.test(ua)
    ? "mobile"
    : "desktop";
  const record = {
    productKey: DEFAULT_PRODUCT_KEY,
    path: page,
    vid,
    lang,
    device,
    ref,
  };

  try {
    if (isDbConfigured()) {
      await recordVisit(record);
    } else if (process.env.NODE_ENV !== "production") {
      // dev-only file fallback; serverless fs is read-only, so skip in prod
      await saveToFile({ ...record, ts: new Date().toISOString() });
    }
  } catch {
    return fail("store-failed", 500);
  }
  return ok({ recorded: true });
}
