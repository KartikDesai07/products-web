import { test } from "node:test";
import assert from "node:assert/strict";
import { lockDurationFor, isLocked, LOCK_THRESHOLD, MAX_LOCK_MS } from "./login-throttle.ts";

test("no lock below the threshold", () => {
  for (let i = 0; i < LOCK_THRESHOLD; i++) assert.equal(lockDurationFor(i), 0);
});

test("lock grows exponentially and is capped", () => {
  assert.equal(lockDurationFor(LOCK_THRESHOLD), 30_000);
  assert.equal(lockDurationFor(LOCK_THRESHOLD + 1), 60_000);
  assert.equal(lockDurationFor(LOCK_THRESHOLD + 2), 120_000);
  assert.equal(lockDurationFor(LOCK_THRESHOLD + 50), MAX_LOCK_MS);
});

test("isLocked compares against now", () => {
  assert.equal(isLocked(null, 100), false);
  assert.equal(isLocked(50, 100), false);
  assert.equal(isLocked(200, 100), true);
});
