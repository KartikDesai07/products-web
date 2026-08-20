import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "crypto";

/**
 * Field-level credential vault — AES-256-GCM, mirroring the hub vault's
 * discipline: 12-byte random IV per encryption (never reused), full 16-byte
 * auth tag, AAD binding the ciphertext to its owning record (a value swapped
 * between records refuses to decrypt), versioned keys for rotation, and
 * decrypt errors that never carry plaintext or key material.
 *
 * Storage format: "v<version>.<kcv hex>.<iv b64>.<tag b64>.<ciphertext b64>"
 * where kcv is a short key check value — a fingerprint of the key that
 * sealed the record. On decrypt we confirm the resolved key's fingerprint
 * matches before touching the ciphertext, so swapping VAULT_KEY without
 * bumping VAULT_KEY_VERSION fails LOUDLY ("wrong key for this version")
 * instead of silently corrupting records.
 *
 * Keys: VAULT_KEY (current) + optional VAULT_KEY_VERSION (default 1).
 * After a rotation, keep the old key readable as VAULT_KEY_V<n> until every
 * stored secret has been re-encrypted under the new version.
 */
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
const KCV_BYTES = 4;
const HEX_KEY_RE = /^[0-9a-fA-F]{64}$/;

/** Non-secret fingerprint of a key — HMAC of a fixed label, truncated. */
function keyCheckValue(key: Buffer): string {
  return createHmac("sha256", key)
    .update("tezpos-vault-kcv")
    .digest("hex")
    .slice(0, KCV_BYTES * 2);
}

export class VaultError extends Error {}

function decodeKey(raw: string, envVar: string): Buffer {
  const buf = HEX_KEY_RE.test(raw)
    ? Buffer.from(raw, "hex")
    : Buffer.from(raw, "base64");
  if (buf.length !== KEY_BYTES) {
    throw new VaultError(`${envVar} must decode to exactly ${KEY_BYTES} bytes`);
  }
  return buf;
}

function currentVersion(): number {
  const v = Number(process.env.VAULT_KEY_VERSION ?? "1");
  if (!Number.isInteger(v) || v < 1) {
    throw new VaultError("VAULT_KEY_VERSION must be a positive integer");
  }
  return v;
}

function keyForVersion(version: number): Buffer {
  if (version === currentVersion()) {
    const raw = process.env.VAULT_KEY;
    if (!raw) throw new VaultError("VAULT_KEY is not set");
    return decodeKey(raw, "VAULT_KEY");
  }
  const envVar = `VAULT_KEY_V${version}`;
  const raw = process.env[envVar];
  if (!raw) throw new VaultError(`${envVar} is not set (needed for old secrets)`);
  return decodeKey(raw, envVar);
}

export function isVaultConfigured(): boolean {
  try {
    keyForVersion(currentVersion());
    return true;
  } catch {
    return false;
  }
}

/** AAD binds a secret to its record — parts must be stable identifiers. */
export function buildAad(parts: string[]): Buffer {
  if (parts.some((p) => p.includes("|"))) {
    throw new VaultError("AAD parts must not contain '|'");
  }
  return Buffer.from(parts.join("|"), "utf8");
}

export function encryptSecret(plaintext: string, aad: Buffer): string {
  const version = currentVersion();
  const key = keyForVersion(version);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(aad);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    `v${version}`,
    keyCheckValue(key),
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(".");
}

export function decryptSecret(stored: string, aad: Buffer): string {
  const parts = stored.split(".");
  if (parts.length !== 5 || !/^v\d+$/.test(parts[0])) {
    throw new VaultError("stored secret has an unrecognized format");
  }
  const version = Number(parts[0].slice(1));
  const kcv = parts[1];
  const iv = Buffer.from(parts[2], "base64");
  const tag = Buffer.from(parts[3], "base64");
  const ciphertext = Buffer.from(parts[4], "base64");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new VaultError("stored secret has malformed iv/tag");
  }
  const key = keyForVersion(version);
  if (keyCheckValue(key) !== kcv) {
    throw new VaultError(
      `wrong key for version ${version} — VAULT_KEY does not match the key ` +
        `this record was sealed with (check VAULT_KEY / VAULT_KEY_V${version})`
    );
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: TAG_BYTES,
  });
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new VaultError(
      "decrypt failed — ciphertext, tag, or record binding does not authenticate"
    );
  }
}
