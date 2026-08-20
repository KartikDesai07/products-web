import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeUserToken,
  readUserToken,
  isSessionConfigured,
} from "./admin-auth.ts";

// signingKey() caches the derived key per process, so all tests here share
// one secret. A separate secret would need a fresh process (module cache).
const SECRET = "correct-horse-battery";

test("user token carries id + epoch and verifies", async () => {
  const t = await makeUserToken(SECRET, "64b7f0a1c9e77b0012345678", 3);
  assert.deepEqual(await readUserToken(SECRET, t), {
    userId: "64b7f0a1c9e77b0012345678",
    epoch: 3,
  });
});

test("user token rejects tamper / malformed / expired-shape", async () => {
  assert.equal(await readUserToken(SECRET, undefined), null);
  assert.equal(await readUserToken(SECRET, "a.b.c"), null); // wrong part count
  const t = await makeUserToken(SECRET, "id1", 1);
  const [uid, ep, exp, sig] = t.split(".");
  const flip = sig[0] === "a" ? "b" : "a";
  assert.equal(await readUserToken(SECRET, `${uid}.${ep}.${exp}.${flip}${sig.slice(1)}`), null);
  const past = String(Date.now() - 1000);
  assert.equal(await readUserToken(SECRET, `${uid}.${ep}.${past}.${sig}`), null);
});

test("isSessionConfigured requires a usable key", () => {
  const ss = process.env.SESSION_SECRET;
  const pw = process.env.ADMIN_PASSWORD;
  try {
    delete process.env.ADMIN_PASSWORD;
    process.env.SESSION_SECRET = "short-invalid"; // not 32-byte hex/base64
    assert.equal(isSessionConfigured(), false);
    process.env.SESSION_SECRET = Buffer.alloc(32, 7).toString("base64"); // valid 32B
    assert.equal(isSessionConfigured(), true);
    delete process.env.SESSION_SECRET;
    process.env.ADMIN_PASSWORD = "a-strong-pass"; // >=8
    assert.equal(isSessionConfigured(), true);
    delete process.env.ADMIN_PASSWORD;
    assert.equal(isSessionConfigured(), false);
  } finally {
    if (ss === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = ss;
    if (pw === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = pw;
  }
});
