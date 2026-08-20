import { test } from "node:test";
import assert from "node:assert/strict";
import { can, ROLE_PERMISSIONS, ROLES, isRole } from "./rbac.ts";

test("owner has every permission", () => {
  for (const perm of ROLE_PERMISSIONS.owner) {
    assert.equal(can("owner", perm), true);
  }
  assert.equal(can("owner", "users:manage"), true);
});

test("only owner may manage users", () => {
  assert.equal(can("owner", "users:manage"), true);
  assert.equal(can("admin", "users:manage"), false);
  assert.equal(can("editor", "users:manage"), false);
  assert.equal(can("viewer", "users:manage"), false);
});

test("admin can do everything except user management", () => {
  assert.equal(can("admin", "users:read"), true);
  assert.equal(can("admin", "clients:reveal"), true);
  assert.equal(can("admin", "audit:read"), true);
  assert.equal(can("admin", "leads:delete"), true);
});

test("editor is read+write, no delete/reveal/users/audit", () => {
  assert.equal(can("editor", "clients:write"), true);
  assert.equal(can("editor", "clients:delete"), false);
  assert.equal(can("editor", "clients:reveal"), false);
  assert.equal(can("editor", "users:read"), false);
  assert.equal(can("editor", "audit:read"), false);
});

test("viewer is read-only across resources", () => {
  assert.equal(can("viewer", "leads:read"), true);
  assert.equal(can("viewer", "leads:write"), false);
  assert.equal(can("viewer", "clients:reveal"), false);
});

test("isRole guards unknown strings", () => {
  assert.equal(isRole("owner"), true);
  assert.equal(isRole("root"), false);
  assert.equal(isRole(3), false);
  assert.deepEqual([...ROLES], ["owner", "admin", "editor", "viewer"]);
});
