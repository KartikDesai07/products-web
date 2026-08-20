import { promises as dns } from "dns";

/**
 * Server-only anti-fake layers for the public lead endpoint. These run in
 * addition to the shared syntactic/heuristic checks in lib/leads.ts.
 *
 *   - honeypotTripped: a hidden form field real users never fill.
 *   - emailDomainDeliverable: best-effort DNS check that the domain can
 *     receive mail. FAIL-OPEN — a transient DNS blip must never reject a
 *     real lead (OWASP treats this as a soft signal, not a hard gate).
 *   - verifyTurnstile: the genuinely effective control against direct API
 *     abuse. Inert until TURNSTILE_SECRET is set (opt-in, needs a free
 *     Cloudflare Turnstile widget) — then a valid token is REQUIRED.
 */

const HONEYPOT_FIELD = "company";
const DNS_TIMEOUT_MS = 2000;
const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function honeypotTripped(body: Record<string, unknown>): boolean {
  const v = body[HONEYPOT_FIELD];
  return typeof v === "string" && v.trim().length > 0;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error("dns-timeout")), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

function isNoSuchRecord(err: unknown): boolean {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code: string }).code;
    return code === "ENOTFOUND" || code === "ENODATA";
  }
  return false;
}

/**
 * true if the domain can plausibly receive mail: an MX, or an A/AAAA
 * fallback (RFC 5321 implicit MX). FAIL-OPEN — only a domain that every
 * lookup reports as definitively nonexistent (ENOTFOUND/ENODATA) is
 * rejected; a timeout or server failure lets the lead through.
 */
export async function emailDomainDeliverable(email: string): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf("@") + 1);
  if (!domain) return false;

  try {
    const mx = await withTimeout(dns.resolveMx(domain), DNS_TIMEOUT_MS);
    if (mx.length > 0) return true;
  } catch (err) {
    if (!isNoSuchRecord(err)) return true; // transient → fail open
  }

  // No MX — check A (IPv4) and AAAA (IPv6) fallbacks. Fail open unless every
  // lookup reports the record definitively absent.
  let sawTransient = false;
  for (const lookup of [
    () => dns.resolve4(domain),
    () => dns.resolve6(domain),
  ]) {
    try {
      const recs = await withTimeout(lookup(), DNS_TIMEOUT_MS);
      if (recs.length > 0) return true;
    } catch (err) {
      if (!isNoSuchRecord(err)) sawTransient = true;
    }
  }
  return sawTransient; // true (fail-open) if any lookup was transient, else false
}

/**
 * Enforced ONLY when BOTH keys are present — the secret (server verify) and
 * the public site key (client widget). This kills the footgun where a
 * secret-only config would reject every lead because no widget ever issued a
 * token. Setting NEXT_PUBLIC_* requires a rebuild to reach the client bundle.
 */
export function turnstileEnabled(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  );
}

/** Verify a Turnstile token server-side. Only called when enabled. */
export async function verifyTurnstile(
  token: unknown,
  ip: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return true; // not configured → layer inactive
  if (typeof token !== "string" || token.length === 0) return false;
  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    if (ip && ip !== "local") form.set("remoteip", ip);
    const res = await withTimeout(
      fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form }),
      DNS_TIMEOUT_MS * 2
    );
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    // Verification service unreachable — reject, since the whole point of
    // enabling Turnstile is to require a proven challenge.
    return false;
  }
}
