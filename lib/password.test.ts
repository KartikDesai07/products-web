import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, generateTempPassword } from "./password.ts";

test("hash then verify round-trips", async () => {
  const stored = await hashPassword("Sup3r-Secret!");
  assert.match(stored, /^scrypt\$1\$131072\$8\$1\$/);
  assert.equal(await verifyPassword("Sup3r-Secret!", stored), true);
});

test("wrong password fails", async () => {
  const stored = await hashPassword("right-one");
  assert.equal(await verifyPassword("wrong-one", stored), false);
});

test("tampered / malformed stored strings fail closed", async () => {
  assert.equal(await verifyPassword("x", "not-a-hash"), false);
  assert.equal(await verifyPassword("x", "scrypt$1$131072$8$1$bad"), false);
  const stored = await hashPassword("abc");
  const flipped = stored.slice(0, -2) + (stored.endsWith("A") ? "B" : "A") + stored.slice(-1);
  assert.equal(await verifyPassword("abc", flipped), false);
});

test("temp passwords are unique and url-safe", () => {
  const a = generateTempPassword();
  const b = generateTempPassword();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]+$/);
  assert.ok(a.length >= 16);
});
