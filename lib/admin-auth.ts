/**
 * Cookie-session auth for the admin panel. HMAC-SHA256 signed, Web Crypto
 * only, so it runs in the proxy (edge) runtime and route handlers alike.
 *
 * The signing key is, in order of preference:
 *   1. SESSION_SECRET (an independent 32-byte random key) — best: a leaked
 *      cookie then reveals nothing about the admin password.
 *   2. Otherwise a key STRETCHED from ADMIN_PASSWORD with PBKDF2-SHA256
 *      (200k iterations). This makes a leaked cookie an expensive offline
 *      target instead of ~4 hash ops per guess. The derived key is cached
 *      per process/isolate so the stretch runs once, not per request.
 */
export const ADMIN_COOKIE = "tez_admin";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;
const PBKDF2_ITERATIONS = 200_000;
const KEY_BYTES = 32;
const HEX_KEY_RE = /^[0-9a-fA-F]{64}$/;

const encoder = new TextEncoder();
let cachedKey: Promise<CryptoKey> | null = null;

export function adminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.length >= MIN_PASSWORD_LENGTH ? pw : null;
}

function decodeSessionSecret(raw: string): ArrayBuffer | null {
  const buf = HEX_KEY_RE.test(raw)
    ? Buffer.from(raw, "hex")
    : Buffer.from(raw, "base64");
  return buf.length === KEY_BYTES ? Uint8Array.from(buf).buffer : null;
}

async function deriveKeyBytes(secret: string): Promise<ArrayBuffer> {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode("tezpos-admin-session-v1"),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    material,
    KEY_BYTES * 8
  );
  return bits;
}

/** Resolve (and cache) the HMAC signing key from the configured secret. */
function signingKey(secret: string): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  cachedKey = (async () => {
    const sessionSecret = process.env.SESSION_SECRET;
    const keyBytes = sessionSecret
      ? decodeSessionSecret(sessionSecret) ?? (await deriveKeyBytes(secret))
      : await deriveKeyBytes(secret);
    return crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );
  })();
  return cachedKey;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Length-safe, constant-time byte compare (Buffer.equals is not CT). */
function constantTimeEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Value handed to signingKey(); SESSION_SECRET overrides it inside signingKey. */
export function sessionSecret(): string {
  return adminPassword() ?? "";
}

function hasValidSessionSecret(): boolean {
  const raw = process.env.SESSION_SECRET;
  return raw !== undefined && raw !== "" && decodeSessionSecret(raw) !== null;
}

/** True only when a USABLE signing key exists: a valid 32-byte SESSION_SECRET,
 *  or ADMIN_PASSWORD present. A malformed SESSION_SECRET is treated as unset so
 *  the flow fails loud (503 / login) instead of signing with a weak derived key. */
export function isSessionConfigured(): boolean {
  return hasValidSessionSecret() || adminPassword() !== null;
}

/** Identity-bearing token: "userId.epoch.expiryMs.signature". Edge-safe (Web Crypto). */
export async function makeUserToken(
  secret: string,
  userId: string,
  epoch: number
): Promise<string> {
  const expires = Date.now() + SESSION_TTL_MS;
  const payload = `${userId}.${epoch}.${expires}`;
  const key = await signingKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function readUserToken(
  secret: string,
  token: string | undefined
): Promise<{ userId: string; epoch: number } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, epochStr, expStr, sigHex] = parts;
  const expires = Number(expStr);
  const epoch = Number(epochStr);
  if (!userId || !Number.isInteger(epoch) || !Number.isFinite(expires)) return null;
  if (expires < Date.now()) return null;
  const key = await signingKey(secret);
  const expected = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${userId}.${epochStr}.${expStr}`)
  );
  const provided = Buffer.from(sigHex, "hex");
  const expectedBuf = Buffer.from(new Uint8Array(expected));
  return constantTimeEqual(expectedBuf, provided) ? { userId, epoch } : null;
}
