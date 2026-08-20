import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type BinaryLike,
  type ScryptOptions,
} from "node:crypto";
import { promisify } from "node:util";

/**
 * Password hashing for admin user accounts. Node's built-in scrypt (no native
 * dependency) with OWASP Password Storage parameters. Format is versioned and
 * self-describing so parameters can evolve without a migration:
 *   scrypt$1$<N>$<r>$<p>$<saltB64>$<hashB64>
 */
const N = 2 ** 17; // 131072 — OWASP scrypt baseline cost
const R = 8;
const P = 1;
const KEYLEN = 64;
const MAXMEM = 256 * 1024 * 1024; // N=2^17 exceeds Node's 32 MiB default cap
const SALT_BYTES = 16;
// promisify(scryptCb) resolves to scrypt's 3-arg (no-options) overload only —
// a TS limitation with overloaded callback functions — so the 4-arg
// (options-taking) shape is asserted explicitly here.
const scrypt = promisify(scryptCb) as (
  password: BinaryLike,
  salt: BinaryLike,
  keylen: number,
  options: ScryptOptions
) => Promise<Buffer>;

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = (await scrypt(plain, salt, KEYLEN, {
    N, r: R, p: P, maxmem: MAXMEM,
  })) as Buffer;
  return `scrypt$1$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(plain: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 7 || parts[0] !== "scrypt") return false;
  const n = Number(parts[2]);
  const r = Number(parts[3]);
  const p = Number(parts[4]);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) return false;
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[5], "base64");
    expected = Buffer.from(parts[6], "base64");
  } catch {
    return false;
  }
  if (expected.length === 0) return false;
  const actual = (await scrypt(plain, salt, expected.length, {
    N: n, r, p, maxmem: MAXMEM,
  })) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Owner-reset / bootstrap temp password: URL-safe, ~20 chars, ~120 bits. */
export function generateTempPassword(): string {
  return randomBytes(15).toString("base64url");
}
