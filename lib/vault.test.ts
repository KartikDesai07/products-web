import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "crypto";
import {
  buildAad,
  decryptSecret,
  encryptSecret,
  isVaultConfigured,
  VaultError,
} from "./vault.ts";

function withKeys(
  env: Record<string, string | undefined>,
  fn: () => void
): void {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  try {
    fn();
  } finally {
    process.env = saved;
  }
}

const KEY_A = randomBytes(32).toString("base64");
const KEY_B = randomBytes(32).toString("base64");

test("round-trips a secret with matching AAD", () => {
  withKeys({ VAULT_KEY: KEY_A, VAULT_KEY_VERSION: "1" }, () => {
    const aad = buildAad(["client1", "cred1"]);
    const enc = encryptSecret("hunter2", aad);
    assert.equal(decryptSecret(enc, aad), "hunter2");
  });
});

test("stored format is v1.kcv.iv.tag.ct (5 parts) and hides plaintext", () => {
  withKeys({ VAULT_KEY: KEY_A }, () => {
    const enc = encryptSecret("plainsecret", buildAad(["c", "d"]));
    assert.equal(enc.split(".").length, 5);
    assert.equal(enc.startsWith("v1."), true);
    assert.equal(enc.includes("plainsecret"), false);
  });
});

test("fresh IV per encryption (no nonce reuse)", () => {
  withKeys({ VAULT_KEY: KEY_A }, () => {
    const aad = buildAad(["c", "d"]);
    const a = encryptSecret("x", aad).split(".")[2];
    const b = encryptSecret("x", aad).split(".")[2];
    assert.notEqual(a, b);
  });
});

test("rejects a mismatched AAD (record-swap protection)", () => {
  withKeys({ VAULT_KEY: KEY_A }, () => {
    const enc = encryptSecret("s", buildAad(["client1", "cred1"]));
    assert.throws(
      () => decryptSecret(enc, buildAad(["client2", "cred9"])),
      VaultError
    );
  });
});

test("rejects tampered ciphertext", () => {
  withKeys({ VAULT_KEY: KEY_A }, () => {
    const aad = buildAad(["c", "d"]);
    const parts = encryptSecret("s", aad).split(".");
    const ct = Buffer.from(parts[4], "base64");
    ct[0] ^= 0xff;
    parts[4] = ct.toString("base64");
    assert.throws(() => decryptSecret(parts.join("."), aad), VaultError);
  });
});

test("detects a wrong key for the same version (KCV guard)", () => {
  const aad = buildAad(["c", "d"]);
  let enc = "";
  withKeys({ VAULT_KEY: KEY_A, VAULT_KEY_VERSION: "1" }, () => {
    enc = encryptSecret("s", aad);
  });
  withKeys({ VAULT_KEY: KEY_B, VAULT_KEY_VERSION: "1" }, () => {
    assert.throws(() => decryptSecret(enc, aad), /wrong key for version 1/);
  });
});

test("reads an old version via VAULT_KEY_V<n> after rotation", () => {
  const aad = buildAad(["c", "d"]);
  let encV1 = "";
  withKeys({ VAULT_KEY: KEY_A, VAULT_KEY_VERSION: "1" }, () => {
    encV1 = encryptSecret("legacy", aad);
  });
  withKeys(
    { VAULT_KEY: KEY_B, VAULT_KEY_VERSION: "2", VAULT_KEY_V1: KEY_A },
    () => {
      assert.equal(decryptSecret(encV1, aad), "legacy");
      const encV2 = encryptSecret("fresh", aad);
      assert.equal(encV2.startsWith("v2."), true);
      assert.equal(decryptSecret(encV2, aad), "fresh");
    }
  );
});

test("rejects a key that is not 32 bytes", () => {
  withKeys({ VAULT_KEY: "too-short" }, () => {
    assert.throws(() => encryptSecret("s", buildAad(["c", "d"])), VaultError);
  });
});

test("AAD parts may not contain the separator", () => {
  assert.throws(() => buildAad(["a|b", "c"]), VaultError);
});

test("isVaultConfigured reflects key presence/validity", () => {
  withKeys({ VAULT_KEY: KEY_A }, () => assert.equal(isVaultConfigured(), true));
  withKeys({ VAULT_KEY: undefined }, () =>
    assert.equal(isVaultConfigured(), false)
  );
});
