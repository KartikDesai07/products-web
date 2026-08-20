# Admin User Management + RBAC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single `ADMIN_PASSWORD` gate with multi-user, role-based
admin access (Owner/Admin/Editor/Viewer) plus an env-seeded first-run Owner that
is forced to change its password on first login.

**Architecture:** Pure RBAC + scrypt password libs (client-safe where possible)
→ a `User` Mongoose model + repo with last-owner invariants → identity-bearing
HMAC cookies (`userId.epoch.expiry.sig`) with per-user `sessionEpoch` for instant
revocation → coarse edge gate in `proxy.ts`, authoritative `requirePermission`
checks in every route/page → a Users management UI. All work lands in
`website/` (standalone; NOT an npm workspace member).

**Tech Stack:** Next.js 16.3.1 (App Router, `proxy.ts`), React 19, Mongoose 9,
TypeScript strict, Tailwind v4, `node --test --experimental-strip-types`.

**Spec:** `website/docs/specs/2026-08-20-admin-users-rbac-design.md` (read it
alongside this plan — the plan argues from it).

## Global Constraints

- All commands run from `website/` (own `node_modules`/lockfile). Every verify
  step: `npx tsc --noEmit` + `npm run lint` + `npm test` must be green.
- **NEVER `next build`** to typecheck (low-RAM box OOMs) — use `npx tsc --noEmit`.
- Live DB legs use the scratch mongod at `127.0.0.1:27017` only.
- TypeScript strict: no `any`, no `@ts-ignore` without a comment. API envelope
  everywhere: `{ success:true, data }` / `{ success:false, error }` via `ok()`/`fail()`.
- No `console.*` in `lib/**` or `app/**`. No secrets in code/logs/errors;
  `passHash` never enters a DTO, log, or error. No hardcoded cafe name.
- Test files live under `lib/**/*.test.ts` (the `npm test` glob picks them up
  automatically — no package.json change needed). Import siblings with the `.ts`
  extension (e.g. `from "./rbac.ts"`), matching `lib/admin-auth.test.ts`.
- scrypt params are fixed constants (OWASP): `N=2**17, r=8, p=1, keylen=64,
  maxmem=256*1024*1024`. Never inline these as magic numbers elsewhere.
- Read `node_modules/next/dist/docs/` before touching routing/proxy if a Next 16
  API is unfamiliar (per `website/AGENTS.md`).

---

## Phase 1 — Pure core libraries (no DB, no wiring, fully unit-tested)

### Task 1: RBAC roles + permissions

**Files:**
- Create: `lib/rbac.ts`
- Test: `lib/rbac.test.ts`

**Interfaces:**
- Produces: `type Role = "owner"|"admin"|"editor"|"viewer"`;
  `type Permission` (union of the strings below); `ROLES`, `PERMISSIONS`,
  `ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>>`,
  `ROLE_LABEL: Record<Role,string>`; `can(role: Role, perm: Permission): boolean`;
  `isRole(v: unknown): v is Role`.

- [ ] **Step 1: Write the failing test** — `lib/rbac.test.ts`

```ts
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
```

- [ ] **Step 2: Run it to confirm it fails** — `npm test` → FAIL (`Cannot find module './rbac.ts'`).

- [ ] **Step 3: Write `lib/rbac.ts`**

```ts
/**
 * Role-based access control for the admin panel. Pure data + a predicate — no
 * node/crypto imports, so this is safe to import from client components (nav
 * visibility) and server routes alike. Roles are named bundles of permission
 * strings; every route checks a PERMISSION, never a role name (OWASP: authorize
 * the specific action, deny by default).
 */
export const ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "leads:read", "leads:write", "leads:delete",
  "clients:read", "clients:write", "clients:delete", "clients:reveal",
  "products:read", "products:write", "products:delete",
  "users:read", "users:manage",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ADMIN_PERMS: Permission[] = [
  "leads:read", "leads:write", "leads:delete",
  "clients:read", "clients:write", "clients:delete", "clients:reveal",
  "products:read", "products:write", "products:delete",
  "users:read", "audit:read",
];
const EDITOR_PERMS: Permission[] = [
  "leads:read", "leads:write",
  "clients:read", "clients:write",
  "products:read", "products:write",
];
const VIEWER_PERMS: Permission[] = ["leads:read", "clients:read", "products:read"];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(PERMISSIONS),
  admin: new Set(ADMIN_PERMS),
  editor: new Set(EDITOR_PERMS),
  viewer: new Set(VIEWER_PERMS),
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export function can(role: Role, perm: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(perm) ?? false;
}

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}
```

- [ ] **Step 4: Run tests** — `npm test` → PASS.
- [ ] **Step 5: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 6: Commit** — `feat(admin): rbac roles + permission map`.

---

### Task 2: scrypt password hashing

**Files:**
- Create: `lib/password.ts`
- Test: `lib/password.test.ts`

**Interfaces:**
- Produces: `hashPassword(plain: string): Promise<string>`;
  `verifyPassword(plain: string, stored: string): Promise<boolean>`;
  `generateTempPassword(): string`.

- [ ] **Step 1: Write the failing test** — `lib/password.test.ts`

```ts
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
```

- [ ] **Step 2: Run it** — `npm test` → FAIL (module missing).

- [ ] **Step 3: Write `lib/password.ts`**

```ts
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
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
const scrypt = promisify(scryptCb);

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
```

- [ ] **Step 4: Run tests** — `npm test` → PASS.
- [ ] **Step 5: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 6: Commit** — `feat(admin): scrypt password hashing (OWASP params)`.

---

### Task 3: login throttle (pure backoff math)

**Files:**
- Create: `lib/login-throttle.ts`
- Test: `lib/login-throttle.test.ts`

**Interfaces:**
- Produces: `LOCK_THRESHOLD`, `BASE_LOCK_MS`, `MAX_LOCK_MS`;
  `lockDurationFor(failedAttempts: number): number`;
  `isLocked(lockedUntil: number | null, now: number): boolean`.

- [ ] **Step 1: Write the failing test** — `lib/login-throttle.test.ts`

```ts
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
```

- [ ] **Step 2: Run it** — `npm test` → FAIL.

- [ ] **Step 3: Write `lib/login-throttle.ts`**

```ts
/**
 * Exponential per-account login backoff. Never a permanent lockout — a fixed
 * lock would let an attacker (or a fat-fingered Owner) brick the account, a DoS
 * vector OWASP warns against. Lock starts short and doubles, capped at 15 min.
 */
export const LOCK_THRESHOLD = 5; // failed attempts tolerated before locking
export const BASE_LOCK_MS = 30_000; // first lock: 30s
export const MAX_LOCK_MS = 15 * 60_000; // cap: 15 min

export function lockDurationFor(failedAttempts: number): number {
  if (failedAttempts < LOCK_THRESHOLD) return 0;
  const over = failedAttempts - LOCK_THRESHOLD; // 0,1,2,...
  return Math.min(BASE_LOCK_MS * 2 ** over, MAX_LOCK_MS);
}

export function isLocked(lockedUntil: number | null, now: number): boolean {
  return lockedUntil !== null && lockedUntil > now;
}
```

- [ ] **Step 4: Run tests** — PASS. **Step 5:** `npx tsc --noEmit && npm run lint`.
- [ ] **Step 6: Commit** — `feat(admin): per-account login backoff math`.

---

### Task 4: identity-bearing session token

**Files:**
- Modify: `lib/admin-auth.ts` (append new exports; leave existing ones untouched)
- Test: `lib/admin-auth.test.ts` (append cases)

**Interfaces:**
- Consumes (already in the file): `SESSION_TTL_MS`, `signingKey()`, `encoder`,
  `toHex()`, `constantTimeEqual()`, `adminPassword()`.
- Produces: `sessionSecret(): string`; `isSessionConfigured(): boolean`;
  `makeUserToken(secret: string, userId: string, epoch: number): Promise<string>`;
  `readUserToken(secret: string, token: string | undefined): Promise<{ userId: string; epoch: number } | null>`.

- [ ] **Step 1: Append failing tests** — `lib/admin-auth.test.ts`

```ts
import { makeUserToken, readUserToken } from "./admin-auth.ts";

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
```

- [ ] **Step 2: Run it** — `npm test` → FAIL (exports missing).

- [ ] **Step 3: Append to `lib/admin-auth.ts`** (after `passwordMatches`)

```ts
/** Value handed to signingKey(); SESSION_SECRET overrides it inside signingKey. */
export function sessionSecret(): string {
  return adminPassword() ?? "";
}

/** True when cookies can be signed/verified: SESSION_SECRET or ADMIN_PASSWORD present. */
export function isSessionConfigured(): boolean {
  return Boolean(process.env.SESSION_SECRET) || adminPassword() !== null;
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
```

- [ ] **Step 4: Run tests** — PASS (old + new). **Step 5:** `npx tsc --noEmit && npm run lint`.
- [ ] **Step 6: Commit** — `feat(admin): identity-bearing session token (userId+epoch)`.

**Phase 1 verify:** `npx tsc --noEmit && npm run lint && npm test` all green.

---

## Phase 2 — User data layer (model + repo + bootstrap)

### Task 5: shared admin types for users

**Files:**
- Modify: `lib/admin/types.ts` (append)

**Interfaces:**
- Produces: `SessionUser`, `UserDto`, `Authed` types.

- [ ] **Step 1: Append to `lib/admin/types.ts`** (top import + new types)

```ts
import type { Role } from "@/lib/rbac";

/** The minimal, client-safe identity attached to a request. NEVER carries passHash. */
export type SessionUser = { id: string; email: string; name: string; role: Role };

export type UserDto = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: "active" | "disabled";
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

/** Result of a successful session check (see requireAuth / requireUserPage). */
export type Authed = { user: SessionUser; mustChangePassword: boolean };
```

- [ ] **Step 2: `npx tsc --noEmit && npm run lint`** → clean (types only).
- [ ] **Step 3: Commit** — `feat(admin): SessionUser/UserDto/Authed types`.

---

### Task 6: User model

**Files:**
- Create: `lib/models/user.ts`

**Interfaces:**
- Consumes: `ROLES`, `Role` from `@/lib/rbac`.
- Produces: `IUser` interface; `User` Mongoose model (unique index on `email`).

- [ ] **Step 1: Write `lib/models/user.ts`**

```ts
import mongoose, { Schema, type Model } from "mongoose";
import { ROLES, type Role } from "@/lib/rbac";

/**
 * An admin account. `passHash` is ALWAYS a scrypt-hashed string (lib/password) —
 * plaintext never touches the database, DTOs, or logs. `sessionEpoch` is embedded
 * in the user's cookie; bumping it invalidates all of that user's live sessions.
 */
export interface IUser {
  _id: mongoose.Types.ObjectId;
  email: string;
  name: string;
  role: Role;
  passHash: string;
  status: "active" | "disabled";
  mustChangePassword: boolean;
  sessionEpoch: number;
  failedAttempts: number;
  lockedUntil: number | null;
  lastLoginAt: Date | null;
  createdBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 160 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, enum: ROLES, required: true },
    passHash: { type: String, required: true },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    mustChangePassword: { type: Boolean, default: false },
    sessionEpoch: { type: Number, default: 1 },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Number, default: null },
    lastLoginAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const User =
  (mongoose.models.User as Model<IUser>) ??
  mongoose.model<IUser>("User", userSchema);
```

- [ ] **Step 2: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 3: Commit** — `feat(admin): User model (unique email, role enum, epoch)`.

---

### Task 7: Users repository

**Files:**
- Create: `lib/repos/users.ts`

**Interfaces:**
- Consumes: `User`, `IUser`; `hashPassword`, `verifyPassword`, `generateTempPassword`;
  `isRole`, `Role`; `SessionUser`, `UserDto`, `Authed`; `lockDurationFor`, `isLocked`;
  `connectDB`.
- Produces (exact signatures the routes/guards rely on):
  - `listUsers(): Promise<UserDto[]>`
  - `verifyLogin(email, password): Promise<{ ok:true; user:{ id:string; sessionEpoch:number; mustChangePassword:boolean } } | { ok:false; reason:"invalid"|"locked" }>`
  - `authenticateSession(userId: string, epoch: number): Promise<Authed | null>`
  - `changeOwnPassword(userId, currentPw, newPw): Promise<{ ok:true; sessionEpoch:number } | { ok:false; reason:"wrong-current"|"weak"|"not-found" }>`
  - `createUser({ email, name, role }, byId): Promise<{ ok:true; user:UserDto; tempPassword:string } | { ok:false; reason:"duplicate-email"|"invalid" }>`
  - `adminSetRole(targetId, role, actingId): Promise<UserDto | UserOpError>`
  - `adminSetStatus(targetId, status, actingId): Promise<UserDto | UserOpError>`
  - `adminResetPassword(targetId, actingId): Promise<{ user:UserDto; tempPassword:string } | UserOpError>`
  - `adminDeleteUser(targetId, actingId): Promise<"ok" | UserOpError>`
  - `type UserOpError = "not-found"|"duplicate-email"|"last-owner"|"self-forbidden"|"invalid"`
- **Invariants:** never orphan all Owners; a user cannot change own role or
  disable/delete self.

- [ ] **Step 1: Write `lib/repos/users.ts`**

```ts
import { connectDB } from "@/lib/db";
import { User, type IUser } from "@/lib/models/user";
import { hashPassword, verifyPassword, generateTempPassword } from "@/lib/password";
import { lockDurationFor, isLocked } from "@/lib/login-throttle";
import { isRole, type Role } from "@/lib/rbac";
import type { Authed, SessionUser, UserDto } from "@/lib/admin/types";

const MIN_PASSWORD_LENGTH = 8;

export type UserOpError =
  | "not-found"
  | "duplicate-email"
  | "last-owner"
  | "self-forbidden"
  | "invalid";

function toDto(u: IUser): UserDto {
  return {
    id: u._id.toString(),
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    mustChangePassword: u.mustChangePassword,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  };
}

function toSession(u: IUser): SessionUser {
  return { id: u._id.toString(), email: u.email, name: u.name, role: u.role };
}

function isDuplicateKey(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: number }).code === 11000;
}

/** Active Owners other than `excludeId`. Guards the "never zero Owners" rule. */
async function countActiveOwners(excludeId: string): Promise<number> {
  return User.countDocuments({ role: "owner", status: "active", _id: { $ne: excludeId } });
}

export async function listUsers(): Promise<UserDto[]> {
  await connectDB();
  const rows = await User.find().sort({ createdAt: 1 }).lean<IUser[]>();
  return rows.map(toDto);
}

export async function verifyLogin(
  email: string,
  password: string
): Promise<
  | { ok: true; user: { id: string; sessionEpoch: number; mustChangePassword: boolean } }
  | { ok: false; reason: "invalid" | "locked" }
> {
  await connectDB();
  const u = await User.findOne({ email }).exec();
  const now = Date.now();
  // No user-enumeration: unknown email and disabled account both look "invalid".
  if (!u || u.status !== "active") return { ok: false, reason: "invalid" };
  if (isLocked(u.lockedUntil, now)) return { ok: false, reason: "locked" };

  if (!(await verifyPassword(password, u.passHash))) {
    u.failedAttempts += 1;
    const lock = lockDurationFor(u.failedAttempts);
    if (lock > 0) u.lockedUntil = now + lock;
    await u.save();
    return { ok: false, reason: isLocked(u.lockedUntil, now) ? "locked" : "invalid" };
  }

  u.failedAttempts = 0;
  u.lockedUntil = null;
  u.lastLoginAt = new Date();
  await u.save();
  return {
    ok: true,
    user: { id: u._id.toString(), sessionEpoch: u.sessionEpoch, mustChangePassword: u.mustChangePassword },
  };
}

export async function authenticateSession(
  userId: string,
  epoch: number
): Promise<Authed | null> {
  if (!/^[a-f0-9]{24}$/.test(userId)) return null;
  await connectDB();
  const u = await User.findById(userId).lean<IUser>();
  if (!u || u.status !== "active" || u.sessionEpoch !== epoch) return null;
  return { user: toSession(u), mustChangePassword: u.mustChangePassword };
}

export async function changeOwnPassword(
  userId: string,
  currentPw: string,
  newPw: string
): Promise<
  { ok: true; sessionEpoch: number } | { ok: false; reason: "wrong-current" | "weak" | "not-found" }
> {
  if (newPw.length < MIN_PASSWORD_LENGTH) return { ok: false, reason: "weak" };
  await connectDB();
  const u = await User.findById(userId).exec();
  if (!u) return { ok: false, reason: "not-found" };
  if (!(await verifyPassword(currentPw, u.passHash))) return { ok: false, reason: "wrong-current" };
  u.passHash = await hashPassword(newPw);
  u.mustChangePassword = false;
  u.sessionEpoch += 1; // invalidate other live sessions
  await u.save();
  return { ok: true, sessionEpoch: u.sessionEpoch };
}

export async function createUser(
  input: { email: string; name: string; role: Role },
  byId: string
): Promise<
  { ok: true; user: UserDto; tempPassword: string } | { ok: false; reason: "duplicate-email" | "invalid" }
> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!email || !name || !isRole(input.role)) return { ok: false, reason: "invalid" };
  await connectDB();
  const tempPassword = generateTempPassword();
  try {
    const created = await User.create({
      email,
      name,
      role: input.role,
      passHash: await hashPassword(tempPassword),
      status: "active",
      mustChangePassword: true,
      sessionEpoch: 1,
      createdBy: byId,
    });
    return { ok: true, user: toDto(created.toObject()), tempPassword };
  } catch (e) {
    if (isDuplicateKey(e)) return { ok: false, reason: "duplicate-email" };
    throw e;
  }
}

export async function adminSetRole(
  targetId: string,
  role: string,
  actingId: string
): Promise<UserDto | UserOpError> {
  if (!isRole(role)) return "invalid";
  if (targetId === actingId) return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  if (target.role === "owner" && role !== "owner" && (await countActiveOwners(targetId)) < 1) {
    return "last-owner";
  }
  target.role = role;
  target.sessionEpoch += 1;
  await target.save();
  return toDto(target.toObject());
}

export async function adminSetStatus(
  targetId: string,
  status: string,
  actingId: string
): Promise<UserDto | UserOpError> {
  if (status !== "active" && status !== "disabled") return "invalid";
  if (targetId === actingId && status === "disabled") return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  if (status === "disabled" && target.role === "owner" && (await countActiveOwners(targetId)) < 1) {
    return "last-owner";
  }
  target.status = status;
  target.sessionEpoch += 1;
  await target.save();
  return toDto(target.toObject());
}

export async function adminResetPassword(
  targetId: string,
  actingId: string
): Promise<{ user: UserDto; tempPassword: string } | UserOpError> {
  void actingId; // reserved for future scoping; kept for signature symmetry
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  const tempPassword = generateTempPassword();
  target.passHash = await hashPassword(tempPassword);
  target.mustChangePassword = true;
  target.sessionEpoch += 1;
  await target.save();
  return { user: toDto(target.toObject()), tempPassword };
}

export async function adminDeleteUser(
  targetId: string,
  actingId: string
): Promise<"ok" | UserOpError> {
  if (targetId === actingId) return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  if (target.role === "owner" && (await countActiveOwners(targetId)) < 1) return "last-owner";
  await User.deleteOne({ _id: targetId });
  return "ok";
}
```

- [ ] **Step 2: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 3: Commit** — `feat(admin): users repo (auth, CRUD, last-owner invariants)`.

---

### Task 8: bootstrap first Owner

**Files:**
- Create: `lib/bootstrap.ts`

**Interfaces:**
- Consumes: `User`, `hashPassword`, `adminPassword`, `connectDB`.
- Produces: `ensureBootstrapOwner(): Promise<"seeded" | "exists" | "no-config">`.

- [ ] **Step 1: Write `lib/bootstrap.ts`**

```ts
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { hashPassword } from "@/lib/password";
import { adminPassword } from "@/lib/admin-auth";

/**
 * Seed the first Owner from env on a fresh install. Idempotent: once ANY user
 * exists it does nothing, so env creds only ever SEED — never a standing login.
 * The seeded Owner has mustChangePassword=true (forced first-change). ADMIN_PASSWORD
 * may be removed from the environment after the first password change.
 */
export async function ensureBootstrapOwner(): Promise<"seeded" | "exists" | "no-config"> {
  await connectDB();
  if (await User.exists({})) return "exists";
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const pw = adminPassword(); // ADMIN_PASSWORD, validated ≥8 chars
  if (!email || !pw) return "no-config";
  try {
    await User.create({
      email,
      name: "Owner",
      role: "owner",
      passHash: await hashPassword(pw),
      status: "active",
      mustChangePassword: true,
      sessionEpoch: 1,
      createdBy: null,
    });
    return "seeded";
  } catch {
    // Concurrent boot raced us to the unique email — treat as already seeded.
    return "exists";
  }
}
```

- [ ] **Step 2: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 3: Commit** — `feat(admin): env-seeded first-run Owner (idempotent)`.

**Phase 2 verify (live-leg, local mongod):**
- [ ] Start a scratch mongod at `127.0.0.1:27017`. In a Node REPL / one-off
  `node --experimental-strip-types` script with
  `MONGODB_URI="mongodb://127.0.0.1:27017/tezpos-rbac-scratch"` and
  `OWNER_EMAIL=owner@test.local ADMIN_PASSWORD=bootstrap-123`, call
  `ensureBootstrapOwner()` twice → first returns `"seeded"`, second `"exists"`;
  confirm exactly one Owner doc, `mustChangePassword:true`, `passHash` starts
  `scrypt$1$`. Then `verifyLogin("owner@test.local","bootstrap-123")` → `ok:true`;
  wrong password 6× → eventually `reason:"locked"`. Drop the scratch DB.
- [ ] `npx tsc --noEmit && npm run lint && npm test` green.

---

## Phase 3 — Identity-session swap + login + account

> **Atomicity note:** the cookie format changes here. `proxy.ts`, `requireAdmin`,
> `requireAdminPage`, and the login route all read/write that cookie — Task 10
> switches them **together in one commit** so there is never a state where login
> mints a new-format cookie that an old-format verifier rejects (which would
> ping-pong between `/admin` and `/admin/login`).

### Task 9: audit actor + new actions

**Files:**
- Modify: `lib/models/audit.ts`, `lib/repos/audit.ts`

**Interfaces:**
- Produces: `AUDIT_ACTIONS` gains user/session actions; `IAudit.actor?`;
  `audit(action, target, request, actor?)` where `actor?: { userId: string; email: string }`.

- [ ] **Step 1: Edit `lib/models/audit.ts`** — extend actions + add optional `actor`.

Replace the `AUDIT_ACTIONS` array and `IAudit` interface, and add the actor field:

```ts
export const AUDIT_ACTIONS = [
  "login",
  "credential.reveal",
  "credential.add",
  "credential.delete",
  "client.delete",
  "user.login",
  "user.login_failed",
  "user.locked",
  "user.create",
  "user.update",
  "user.role_change",
  "user.disable",
  "user.enable",
  "user.password_reset",
  "user.password_change",
  "session.revoke_all",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface IAudit {
  _id: mongoose.Types.ObjectId;
  action: AuditAction;
  target: string;
  ip: string;
  actor?: { userId: string; email: string };
  createdAt: Date;
  updatedAt: Date;
}
```

In `auditSchema`, add after `ip`:

```ts
    actor: {
      type: new Schema({ userId: String, email: String }, { _id: false }),
      default: undefined,
    },
```

- [ ] **Step 2: Edit `lib/repos/audit.ts`** — thread the optional actor through.

```ts
export async function audit(
  action: AuditAction,
  target: string,
  request: Request,
  actor?: { userId: string; email: string }
): Promise<void> {
  if (!isDbConfigured()) return;
  const fwd = request.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0].trim().slice(0, 60) : "local";
  try {
    await connectDB();
    await Audit.create({ action, target: target.slice(0, 120), ip, actor });
  } catch {
    // auditing must never break the action it records
  }
}
```

- [ ] **Step 3: `npx tsc --noEmit && npm run lint && npm test`** → clean (enum still valid; existing `audit("login", ...)` calls unaffected).
- [ ] **Step 4: Commit** — `feat(admin): audit actor + user/session actions`.

---

### Task 10: switch session to identity tokens (proxy + guards + login) — ONE commit

**Files:**
- Modify: `lib/api-utils.ts` (reimplement `requireAdmin` on new tokens; add
  `requireAuth`/`requirePermission`/`requireMutableSession`)
- Modify: `lib/admin/guard.ts` (reimplement `requireAdminPage` on new tokens; add
  `requireUserPage`/`requireAccountPage`)
- Modify: `proxy.ts` (coarse gate on `readUserToken`)
- Modify: `app/api/admin/login/route.ts` (email+password, bootstrap, backoff, actor)
- Modify: `app/admin/login/page.tsx` (email + password fields)

**Interfaces:**
- Consumes: `readUserToken`, `sessionSecret`, `isSessionConfigured`, `ADMIN_COOKIE`,
  `makeUserToken`, `SESSION_TTL_MS`; `authenticateSession`, `verifyLogin`;
  `ensureBootstrapOwner`; `can`, `Permission`; `isDbConfigured`; `Authed`.
- Produces: `requireAuth(): Promise<Authed | Response>`;
  `requirePermission(perm): Promise<Authed | Response>`;
  `requireMutableSession(perm): Promise<Authed | Response>`;
  `requireUserPage(perm?): Promise<SessionUser>`;
  `requireAccountPage(): Promise<Authed>`.

- [ ] **Step 1: Rewrite `lib/api-utils.ts` auth section** — keep `ok/fail/readJson/sameOrigin/isObjectIdString`; replace the imports + `requireAdmin`.

```ts
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  readUserToken,
  sessionSecret,
} from "@/lib/admin-auth";
import { isDbConfigured } from "@/lib/db";
import { authenticateSession } from "@/lib/repos/users";
import { can, type Permission } from "@/lib/rbac";
import type { Authed } from "@/lib/admin/types";

// ... ok(), fail(), readJson() unchanged ...

/** Authenticate the caller against the signed cookie + live user (epoch/status). */
export async function requireAuth(): Promise<Authed | Response> {
  if (!isSessionConfigured() || !isDbConfigured()) return fail("admin-not-configured", 503);
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const claims = await readUserToken(sessionSecret(), token);
  if (!claims) return fail("unauthorized", 401);
  const authed = await authenticateSession(claims.userId, claims.epoch);
  if (!authed) return fail("unauthorized", 401);
  return authed;
}

/** Authenticate + require a specific permission (BFLA defense — every handler). */
export async function requirePermission(perm: Permission): Promise<Authed | Response> {
  const res = await requireAuth();
  if (res instanceof Response) return res;
  if (!can(res.user.role, perm)) return fail("forbidden", 403);
  return res;
}

/** Permission + block mutations until a forced password change is done. */
export async function requireMutableSession(perm: Permission): Promise<Authed | Response> {
  const res = await requirePermission(perm);
  if (res instanceof Response) return res;
  if (res.mustChangePassword) return fail("must-change-password", 403);
  return res;
}

/**
 * Legacy any-authed gate — kept only until every route adopts requirePermission
 * (Phase 4). Returns null when authenticated, else a 401/503 Response.
 */
export async function requireAdmin(): Promise<Response | null> {
  const res = await requireAuth();
  return res instanceof Response ? res : null;
}

// ... sameOrigin(), isObjectIdString() unchanged ...
```

- [ ] **Step 2: Rewrite `lib/admin/guard.ts`**

```ts
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  readUserToken,
  sessionSecret,
} from "@/lib/admin-auth";
import { isDbConfigured } from "@/lib/db";
import { authenticateSession } from "@/lib/repos/users";
import { can, type Permission } from "@/lib/rbac";
import type { Authed, SessionUser } from "@/lib/admin/types";

async function resolveAuthed(): Promise<Authed | null> {
  if (!isSessionConfigured() || !isDbConfigured()) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const claims = await readUserToken(sessionSecret(), token);
  if (!claims) return null;
  return authenticateSession(claims.userId, claims.epoch);
}

/** Resource-page gate: authenticate, force password change, then check permission. */
export async function requireUserPage(perm?: Permission): Promise<SessionUser> {
  const authed = await resolveAuthed();
  if (!authed) redirect("/admin/login");
  if (authed.mustChangePassword) redirect("/admin/account/password");
  if (perm && !can(authed.user.role, perm)) redirect("/admin");
  return authed.user;
}

/** Account-page gate: authenticate only — never redirects on mustChangePassword
 *  (that page IS where the change happens; redirecting would loop). */
export async function requireAccountPage(): Promise<Authed> {
  const authed = await resolveAuthed();
  if (!authed) redirect("/admin/login");
  return authed;
}

/** Legacy page gate — kept until every page adopts requireUserPage (Phase 4). */
export async function requireAdminPage(): Promise<void> {
  const authed = await resolveAuthed();
  if (!authed) redirect("/admin/login");
  if (authed.mustChangePassword) redirect("/admin/account/password");
}
```

- [ ] **Step 3: Rewrite `proxy.ts` gate** — swap `verifySessionToken` for `readUserToken` (coarse; no DB on edge).

```ts
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  readUserToken,
  sessionSecret,
} from "@/lib/admin-auth";

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const isLoginApi = pathname === "/api/admin/login";
  if (isLoginApi) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  const authed = isSessionConfigured()
    ? (await readUserToken(sessionSecret(), token)) !== null
    : false;

  if (authed && isLoginPage) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (!authed && !isLoginPage) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
```

- [ ] **Step 4: Rewrite `app/api/admin/login/route.ts`**

```ts
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isSessionConfigured,
  makeUserToken,
  sessionSecret,
  SESSION_TTL_MS,
} from "@/lib/admin-auth";
import { isDbConfigured } from "@/lib/db";
import { clientKey, rateLimitAllows } from "@/lib/rate-limit";
import { ensureBootstrapOwner } from "@/lib/bootstrap";
import { verifyLogin } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

const MAX_LEN = 200;
const LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60_000;

export async function POST(request: Request) {
  if (!rateLimitAllows(clientKey(request, "login"), LOGIN_ATTEMPTS, LOGIN_WINDOW_MS)) {
    return Response.json(
      { success: false, error: "Bahut saare tries — 15 minute baad aana" },
      { status: 429 }
    );
  }
  if (!isDbConfigured() || !isSessionConfigured()) {
    return Response.json(
      { success: false, error: "Server setup adhoora — MONGODB_URI, OWNER_EMAIL aur ADMIN_PASSWORD set karo" },
      { status: 503 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return Response.json({ success: false, error: "Invalid request body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || email.length > MAX_LEN || !password || password.length > MAX_LEN) {
    return Response.json({ success: false, error: "Email aur password dono chahiye" }, { status: 400 });
  }

  await ensureBootstrapOwner();
  const result = await verifyLogin(email, password);
  if (!result.ok) {
    await audit(result.reason === "locked" ? "user.locked" : "user.login_failed", email, request);
    const locked = result.reason === "locked";
    return Response.json(
      { success: false, error: locked ? "Account thodi der ke liye locked — baad me try karo" : "Galat email ya password" },
      { status: locked ? 429 : 401 }
    );
  }

  const token = await makeUserToken(sessionSecret(), result.user.id, result.user.sessionEpoch);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  await audit("user.login", email, request, { userId: result.user.id, email });
  return Response.json({ success: true, data: { mustChangePassword: result.user.mustChangePassword } });
}

/** Logout. */
export async function DELETE() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  return Response.json({ success: true, data: { loggedOut: true } });
}
```

- [ ] **Step 5: Update `app/admin/login/page.tsx`** — add an email field and route by `mustChangePassword`. Replace the `useState`/`submit`/email-input region:

Add state: `const [email, setEmail] = useState("");`

Replace `submit()` body's fetch + success branch:

```ts
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { mustChangePassword?: boolean };
      };
      if (!json.success) throw new Error(json.error || "Login failed");
      router.replace(json.data?.mustChangePassword ? "/admin/account/password" : "/admin");
      router.refresh();
```

Add an email `<label>` immediately above the password label:

```tsx
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.22em] text-paper-mut">
            Email
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            autoComplete="username"
            className="mt-1 w-full border-b-2 border-dashed border-paper-ink/25 bg-transparent pb-1.5 text-[15px] text-paper-ink focus:border-amber-deep focus:outline-none"
          />
        </label>
        <div className="h-4" />
```

Remove `autoFocus` from the password input (email now takes focus) and change the
submit `disabled` guard to `busy || email.length === 0 || password.length === 0`.

- [ ] **Step 6: Live verify** — dev server against local mongod:

```sh
MONGODB_URI="mongodb://127.0.0.1:27017/tezpos-rbac" \
OWNER_EMAIL="owner@test.local" ADMIN_PASSWORD="bootstrap-123" \
SESSION_SECRET="$(openssl rand -base64 32)" \
VAULT_KEY="$(openssl rand -base64 32)" npm run dev
```
Open `/admin` → redirected to `/admin/login`. Log in with `owner@test.local` /
`bootstrap-123` → lands on `/admin/account/password` (forced change — page built
in Task 11; until then it 404s, which still proves the redirect). Confirm the
cookie is `userId.epoch.expiry.sig` shape (4 dot-parts) in devtools.

- [ ] **Step 7: `npx tsc --noEmit && npm run lint && npm test`** → green.
- [ ] **Step 8: Commit** — `feat(admin): identity sessions — proxy, guards, login on user tokens`.

---

### Task 11: account profile + password change (self-service + forced)

**Files:**
- Create: `app/api/admin/account/route.ts` (GET own profile)
- Create: `app/api/admin/account/password/route.ts` (POST change own password)
- Create: `components/admin/change-password-form.tsx`
- Create: `app/admin/account/page.tsx`, `app/admin/account/password/page.tsx`

**Interfaces:**
- Consumes: `requireAuth`, `requireAccountPage`, `changeOwnPassword`,
  `makeUserToken`, `sessionSecret`, `ADMIN_COOKIE`, `SESSION_TTL_MS`, `ok`, `fail`,
  `readJson`, `sameOrigin`, `audit`, `AdminShell`, `ROLE_LABEL`.

- [ ] **Step 1: `app/api/admin/account/route.ts`**

```ts
import { ok, requireAuth } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  return ok({ user: auth.user, mustChangePassword: auth.mustChangePassword });
}
```

- [ ] **Step 2: `app/api/admin/account/password/route.ts`** — note: uses
  `requireAuth` (NOT `requireMutableSession`), so a must-change user can act; on
  success it re-issues the cookie with the bumped epoch so the current session
  stays valid.

```ts
import { cookies } from "next/headers";
import { ADMIN_COOKIE, makeUserToken, sessionSecret, SESSION_TTL_MS } from "@/lib/admin-auth";
import { fail, ok, readJson, requireAuth, sameOrigin } from "@/lib/api-utils";
import { changeOwnPassword } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = (await readJson(request)) as { currentPassword?: unknown; newPassword?: unknown } | null;
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!currentPassword || !newPassword) return fail("invalid", 400);

  const result = await changeOwnPassword(auth.user.id, currentPassword, newPassword);
  if (!result.ok) {
    const status = result.reason === "wrong-current" ? 401 : 400;
    return fail(result.reason, status);
  }

  // Epoch was bumped — refresh THIS session's cookie so the user isn't logged out.
  const token = await makeUserToken(sessionSecret(), auth.user.id, result.sessionEpoch);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  await audit("user.password_change", auth.user.email, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ changed: true });
}
```

- [ ] **Step 3: `components/admin/change-password-form.tsx`**

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ERRORS: Record<string, string> = {
  "wrong-current": "Current password galat hai.",
  weak: "Naya password kam se kam 8 characters ka rakho.",
  invalid: "Dono fields bharo.",
  "not-found": "Account nahi mila — dobara login karo.",
  "bad-origin": "Request block ho gayi — page refresh karke phir try karo.",
};

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) throw new Error(ERRORS[json.error ?? ""] ?? "Kuch gadbad — phir try karo.");
      setDone(true);
      setCurrent("");
      setNext("");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad — phir try karo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm rounded-2xl border border-line bg-ink-2 p-5">
      {forced && (
        <p className="mb-4 rounded-lg bg-amber/15 px-3 py-2 text-xs text-amber">
          Pehli baar login — apna password badalna zaroori hai.
        </p>
      )}
      <label className="block">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">Current password</span>
        <input
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
      </label>
      <label className="mt-4 block">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">New password (min 8)</span>
        <input
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
      </label>
      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
      {done && <p className="mt-3 text-xs text-green">Password badal gaya ✓</p>}
      <button
        type="submit"
        disabled={busy || current.length === 0 || next.length < 8}
        className="mt-5 w-full rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {busy ? "Saving…" : "Password badlo"}
      </button>
    </form>
  );
}
```

- [ ] **Step 4: `app/admin/account/page.tsx`**

```tsx
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { requireUserPage } from "@/lib/admin/guard";
import { ROLE_LABEL } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const me = await requireUserPage();
  return (
    <AdminShell session={me}>
      <h1 className="font-display text-2xl font-extrabold text-cream">My account</h1>
      <dl className="mt-4 grid max-w-sm gap-2 rounded-2xl border border-line bg-ink-2 p-5 font-mono text-sm">
        <div className="flex justify-between"><dt className="text-muted">Name</dt><dd className="text-cream">{me.name}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Email</dt><dd className="text-cream">{me.email}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Role</dt><dd className="text-amber">{ROLE_LABEL[me.role]}</dd></div>
      </dl>
      <div className="mt-6"><ChangePasswordForm forced={false} /></div>
    </AdminShell>
  );
}
```

- [ ] **Step 5: `app/admin/account/password/page.tsx`** — forced-change screen; uses
  `requireAccountPage` (no mustChange redirect loop) and does NOT render the shell nav.

```tsx
import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { requireAccountPage } from "@/lib/admin/guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default async function ForcedPasswordPage() {
  const authed = await requireAccountPage();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <p className="mb-2 font-mono text-[11px] tracking-[0.28em] text-muted">BACK OFFICE · {authed.user.email}</p>
      <h1 className="mb-5 font-display text-2xl font-extrabold text-cream">Naya password set karo</h1>
      <ChangePasswordForm forced={authed.mustChangePassword} />
    </main>
  );
}
```

- [ ] **Step 6: Live verify** — resume the dev server from Task 10. Complete the
  forced change → redirected to `/admin`. Log out, log back in with the new
  password (old `bootstrap-123` now fails). Visit `/admin/account`, change the
  password again → session stays valid (cookie re-issued). Confirm `audit` rows
  `user.password_change` with `actor`.
- [ ] **Step 7: `npx tsc --noEmit && npm run lint && npm test`** → green.
- [ ] **Step 8: Commit** — `feat(admin): account profile + forced/self password change`.

**Phase 3 verify:** full green + the login/forced-change/relogin loop works live.

---

## Phase 4 — Granular permissions + Users management

### Task 12: per-route permission checks

**Files (modify — swap the gate in each handler):**
- `app/api/admin/products/route.ts`, `app/api/admin/products/[id]/route.ts`
- `app/api/admin/clients/route.ts`, `app/api/admin/clients/[id]/route.ts`
- `app/api/admin/clients/[id]/credentials/route.ts`, `app/api/admin/clients/[id]/reveal/route.ts`
- `app/api/admin/leads/route.ts`, `app/api/admin/leads/[id]/route.ts`

**Edit recipe (apply per handler):** replace the current two lines

```ts
const gate = await requireAdmin();
if (gate) return gate;
```

with, for a **read** handler:

```ts
const auth = await requirePermission("<perm>");
if (auth instanceof Response) return auth;
```

and for a **mutating** handler (POST/PATCH/DELETE):

```ts
const auth = await requireMutableSession("<perm>");
if (auth instanceof Response) return auth;
```

Update the import in each file from `requireAdmin` to the helper(s) used, and pass
`{ userId: auth.user.id, email: auth.user.email }` as the 4th arg to any existing
`audit(...)` call in that handler (e.g. `credential.reveal`, `client.delete`).

**Exact permission per endpoint:**

| File | Method | Helper + permission |
|---|---|---|
| products/route.ts | GET | `requirePermission("products:read")` |
| products/route.ts | POST | `requireMutableSession("products:write")` |
| products/[id]/route.ts | PATCH | `requireMutableSession("products:write")` |
| clients/route.ts | GET | `requirePermission("clients:read")` |
| clients/route.ts | POST | `requireMutableSession("clients:write")` |
| clients/[id]/route.ts | PATCH | `requireMutableSession("clients:write")` |
| clients/[id]/route.ts | DELETE | `requireMutableSession("clients:delete")` |
| clients/[id]/credentials/route.ts | POST | `requireMutableSession("clients:write")` |
| clients/[id]/credentials/route.ts | DELETE | `requireMutableSession("clients:write")` |
| clients/[id]/reveal/route.ts | POST | `requireMutableSession("clients:reveal")` |
| leads/route.ts | GET | `requirePermission("leads:read")` |
| leads/[id]/route.ts | PATCH | `requireMutableSession("leads:write")` |

- [ ] **Step 1:** Apply the recipe to all 8 files per the table.
- [ ] **Step 2: Live verify (per-role BFLA check)** — create an Editor and a
  Viewer (via the mongod scratch DB or after Task 15). Log in as Viewer, `POST
  /api/admin/products` via curl with the Viewer cookie → `403 forbidden`; `GET
  /api/admin/products` → `200`. Log in as Editor, `POST /api/admin/clients/<id>/reveal`
  → `403`. (Until Task 15's UI exists, seed these users directly in the scratch DB.)
- [ ] **Step 3: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 4: Commit** — `feat(admin): per-route permission checks (BFLA defense)`.

---

### Task 13: per-page permissions + shell nav gating

**Files:**
- Modify: `components/admin/shell.tsx` (accept `session`, gate Users link, add account/role footer)
- Modify: `app/admin/page.tsx`, `app/admin/leads/page.tsx`,
  `app/admin/products/page.tsx`, `app/admin/clients/page.tsx`

**Interfaces:**
- `AdminShell` gains a required prop: `session: SessionUser`.

- [ ] **Step 1: Edit `components/admin/shell.tsx`** — accept the session, build nav
  from the role, gate the new Users link, show who's logged in.

Change imports + the top of the file:

```tsx
import { LayoutDashboard, Users, Package, KeyRound, UserCog, type LucideIcon } from "lucide-react";
import { can } from "@/lib/rbac";
import { ROLE_LABEL } from "@/lib/rbac";
import type { SessionUser } from "@/lib/admin/types";
```

Replace the static `NAV` with a permission-aware builder and thread `session`
through `NavLinks` and `AdminShell`:

```tsx
type NavItem = { href: string; label: string; icon: LucideIcon };

function navFor(session: SessionUser): NavItem[] {
  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/leads", label: "Leads", icon: Users },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/clients", label: "Clients", icon: KeyRound },
  ];
  if (can(session.role, "users:read")) {
    items.push({ href: "/admin/users", label: "Users", icon: UserCog });
  }
  return items;
}
```

`NavLinks` takes `{ vertical, items }` and maps `items` (instead of the old module
`NAV`). `AdminShell` signature becomes
`export function AdminShell({ children, session }: { children: ReactNode; session: SessionUser })`,
computes `const items = navFor(session);`, passes `items` to both `<NavLinks>`
renders, and adds — in the desktop sidebar footer, above `<LogoutButton />`:

```tsx
          <Link href="/admin/account" className="block truncate font-mono text-[11px] text-muted hover:text-cream">
            {session.name} · {ROLE_LABEL[session.role]}
          </Link>
```

- [ ] **Step 2: Update each page** to pass the session and require the right
  permission. Exact edits:

| Page | Guard call | Shell |
|---|---|---|
| `app/admin/page.tsx` | `const me = await requireUserPage();` (replaces `await requireAdminPage();`) | `<AdminShell session={me}>` on every `<AdminShell>` in the file |
| `app/admin/leads/page.tsx` | `const me = await requireUserPage("leads:read");` | `<AdminShell session={me}>` |
| `app/admin/products/page.tsx` | `const me = await requireUserPage("products:read");` | `<AdminShell session={me}>` |
| `app/admin/clients/page.tsx` | `const me = await requireUserPage("clients:read");` | `<AdminShell session={me}>` |

In each page swap the import `requireAdminPage` → `requireUserPage` from
`@/lib/admin/guard`. (The dashboard renders `<AdminShell>` twice — the
SetupNotice branch and the main branch — update both.)

- [ ] **Step 3: Live verify** — log in as Viewer → sidebar shows no "Users" link;
  visiting `/admin/users` directly redirects to `/admin`; visiting
  `/admin/products` works (read). Log in as Owner → "Users" link visible.
- [ ] **Step 4: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 5: Commit** — `feat(admin): per-page permission gates + role-aware nav`.

---

### Task 14: Users management API

**Files:**
- Create: `app/api/admin/users/route.ts` (GET list, POST create)
- Create: `app/api/admin/users/[id]/route.ts` (PATCH role/status/reset, DELETE)

**Interfaces:**
- Consumes: `requirePermission`, `requireMutableSession`, `ok`, `fail`, `readJson`,
  `sameOrigin`, `isObjectIdString`; `listUsers`, `createUser`, `adminSetRole`,
  `adminSetStatus`, `adminResetPassword`, `adminDeleteUser`, `UserOpError`; `audit`.

- [ ] **Step 1: `app/api/admin/users/route.ts`**

```ts
import { fail, ok, readJson, requireMutableSession, requirePermission, sameOrigin } from "@/lib/api-utils";
import { createUser, listUsers } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";

export async function GET() {
  const auth = await requirePermission("users:read");
  if (auth instanceof Response) return auth;
  return ok(await listUsers());
}

export async function POST(request: Request) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);

  const body = (await readJson(request)) as { email?: unknown; name?: unknown; role?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email : "";
  const name = typeof body?.name === "string" ? body.name : "";
  const role = typeof body?.role === "string" ? body.role : "";

  const result = await createUser({ email, name, role: role as never }, auth.user.id);
  if (!result.ok) {
    return fail(result.reason, result.reason === "duplicate-email" ? 409 : 400);
  }
  await audit("user.create", result.user.email, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ user: result.user, tempPassword: result.tempPassword }, 201);
}
```

- [ ] **Step 2: `app/api/admin/users/[id]/route.ts`**

```ts
import { fail, ok, readJson, requireMutableSession, sameOrigin, isObjectIdString } from "@/lib/api-utils";
import { adminDeleteUser, adminResetPassword, adminSetRole, adminSetStatus, type UserOpError } from "@/lib/repos/users";
import { audit } from "@/lib/repos/audit";
import type { AuditAction } from "@/lib/models/audit";

const STATUS_FOR: Record<UserOpError, number> = {
  "not-found": 404,
  "duplicate-email": 409,
  "last-owner": 409,
  "self-forbidden": 403,
  invalid: 400,
};

function isOpError(v: unknown): v is UserOpError {
  return typeof v === "string";
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);
  const { id } = await params;
  if (!isObjectIdString(id)) return fail("invalid", 400);

  const body = (await readJson(request)) as { action?: unknown; role?: unknown; status?: unknown } | null;
  const action = typeof body?.action === "string" ? body.action : "";

  if (action === "role") {
    const role = typeof body?.role === "string" ? body.role : "";
    const res = await adminSetRole(id, role, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    await audit("user.role_change", `${res.email}:${res.role}`, request, { userId: auth.user.id, email: auth.user.email });
    return ok(res);
  }
  if (action === "status") {
    const status = typeof body?.status === "string" ? body.status : "";
    const res = await adminSetStatus(id, status, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    const act: AuditAction = res.status === "disabled" ? "user.disable" : "user.enable";
    await audit(act, res.email, request, { userId: auth.user.id, email: auth.user.email });
    return ok(res);
  }
  if (action === "reset") {
    const res = await adminResetPassword(id, auth.user.id);
    if (isOpError(res)) return fail(res, STATUS_FOR[res]);
    await audit("user.password_reset", res.user.email, request, { userId: auth.user.id, email: auth.user.email });
    return ok({ user: res.user, tempPassword: res.tempPassword });
  }
  return fail("invalid", 400);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireMutableSession("users:manage");
  if (auth instanceof Response) return auth;
  if (!sameOrigin(request)) return fail("bad-origin", 403);
  const { id } = await params;
  if (!isObjectIdString(id)) return fail("invalid", 400);

  const res = await adminDeleteUser(id, auth.user.id);
  if (res !== "ok") return fail(res, STATUS_FOR[res]);
  await audit("user.update", `deleted:${id}`, request, { userId: auth.user.id, email: auth.user.email });
  return ok({ deleted: true });
}
```

> Confirm the `[id]` param shape matches the sibling routes (e.g.
> `app/api/admin/clients/[id]/route.ts`) — Next 16 passes `params` as a Promise;
> mirror whatever that file does exactly.

- [ ] **Step 3: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 4: Commit** — `feat(admin): users management API (create/role/status/reset/delete)`.

---

### Task 15: Users management UI

**Files:**
- Create: `components/admin/users-manager.tsx`
- Create: `app/admin/users/page.tsx`

**Interfaces:**
- Consumes: `requireUserPage("users:read")`, `listUsers`, `AdminShell`,
  `UserDto`, `SessionUser`, `ROLES`, `ROLE_LABEL`, `can`.

- [ ] **Step 1: `app/admin/users/page.tsx`**

```tsx
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { UsersManager } from "@/components/admin/users-manager";
import { requireUserPage } from "@/lib/admin/guard";
import { listUsers } from "@/lib/repos/users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };

export default async function UsersPage() {
  const me = await requireUserPage("users:read");
  const users = await listUsers();
  return (
    <AdminShell session={me}>
      <UsersManager initialUsers={users} me={me} />
    </AdminShell>
  );
}
```

- [ ] **Step 2: `components/admin/users-manager.tsx`**

```tsx
"use client";

import { useState } from "react";
import { ROLES, ROLE_LABEL, can, type Role } from "@/lib/rbac";
import type { SessionUser, UserDto } from "@/lib/admin/types";

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

const ERRORS: Record<string, string> = {
  "duplicate-email": "Ye email pehle se hai.",
  "last-owner": "Aakhri Owner ko hata/badla nahi ja sakta.",
  "self-forbidden": "Apne aap pe ye action allowed nahi.",
  invalid: "Fields sahi bharo.",
  "not-found": "User nahi mila — refresh karo.",
  "bad-origin": "Request block ho gayi — refresh karke phir try karo.",
  forbidden: "Iske liye permission nahi.",
  unauthorized: "Session expire — dobara login karo.",
};
const msg = (code: string) => ERRORS[code] ?? "Kuch gadbad — phir try karo.";

async function parse<T>(res: Response): Promise<T> {
  const json = (await res.json()) as Envelope<T>;
  if (!json.success) throw new Error(msg(json.error));
  return json.data;
}

function TempSlip({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 rounded-xl border border-amber/40 bg-amber/10 p-4 font-mono text-sm">
      <p className="text-[11px] uppercase tracking-[0.24em] text-amber">One-time password — abhi copy karo</p>
      <p className="mt-2 text-muted">{email}</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <code className="truncate text-cream">{password}</code>
        <button
          type="button"
          onClick={async () => { await navigator.clipboard.writeText(password); setCopied(true); }}
          className="shrink-0 rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-amber hover:text-amber"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        User pehli login pe ise badlega. Ye dobara nahi dikhega.
      </p>
      <button type="button" onClick={onClose} className="mt-3 text-[11px] text-amber hover:text-cream">Theek hai, hata do</button>
    </div>
  );
}

function AddUserForm({ onCreated }: { onCreated: (u: UserDto, tempPassword: string) => void }) {
  const [form, setForm] = useState({ email: "", name: "", role: "viewer" as Role });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await parse<{ user: UserDto; tempPassword: string }>(res);
      onCreated(data.user, data.tempPassword);
      setForm({ email: "", name: "", role: "viewer" });
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
    } finally {
      setSaving(false);
    }
  }

  const ok = form.email.trim() && form.name.trim();
  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">Naya user</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Name"
          aria-label="Name"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
        <input
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          placeholder="email@team.in"
          aria-label="Email"
          type="email"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
        <select
          value={form.role}
          onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
          aria-label="Role"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        >
          {ROLES.map((r) => (<option key={r} value={r}>{ROLE_LABEL[r]}</option>))}
        </select>
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={saving || !ok}
        className="mt-4 rounded-full bg-amber px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {saving ? "Adding…" : "Add user"}
      </button>
    </div>
  );
}

function UserRow({ user, me, owners, onChange, onRemove, onReset }: {
  user: UserDto;
  me: SessionUser;
  owners: number;
  onChange: (u: UserDto) => void;
  onRemove: (id: string) => void;
  onReset: (email: string, tempPassword: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSelf = user.id === me.id;
  const isLastOwner = user.role === "owner" && owners <= 1;

  async function patch(action: string, extra: Record<string, string>) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (action === "reset") {
        const data = await parse<{ user: UserDto; tempPassword: string }>(res);
        onChange(data.user);
        onReset(data.user.email, data.tempPassword);
      } else {
        onChange(await parse<UserDto>(res));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`${user.email} ko delete karein?`)) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      await parse<{ deleted: boolean }>(res);
      onRemove(user.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
      setBusy(false);
    }
  }

  return (
    <tr className="border-t border-line align-top">
      <td className="py-3 pr-3">
        <p className="text-sm font-semibold text-cream">{user.name}{isSelf && <span className="ml-2 text-[10px] text-amber">(you)</span>}</p>
        <p className="font-mono text-[11px] text-muted">{user.email}</p>
        {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
      </td>
      <td className="py-3 pr-3">
        <select
          value={user.role}
          disabled={busy || isSelf || isLastOwner}
          onChange={(e) => patch("role", { role: e.target.value })}
          className="rounded-lg border border-line bg-ink-3 px-2 py-1 text-xs text-cream disabled:opacity-50"
          title={isSelf ? "Apna role khud nahi badal sakte" : isLastOwner ? "Aakhri Owner" : undefined}
        >
          {ROLES.map((r) => (<option key={r} value={r}>{ROLE_LABEL[r]}</option>))}
        </select>
      </td>
      <td className="py-3 pr-3">
        <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] ${user.status === "active" ? "bg-green/15 text-green" : "bg-ink-3 text-muted"}`}>
          {user.status === "active" ? "ACTIVE" : "DISABLED"}
        </span>
      </td>
      <td className="py-3 text-right font-mono text-[11px]">
        <div className="flex flex-wrap justify-end gap-1.5">
          <button type="button" disabled={busy} onClick={() => patch("reset", {})} className="rounded-full border border-line px-2.5 py-1 text-muted hover:border-amber hover:text-amber disabled:opacity-40">Reset pwd</button>
          <button
            type="button"
            disabled={busy || (isSelf && user.status === "active") || (user.status === "active" && isLastOwner)}
            onClick={() => patch("status", { status: user.status === "active" ? "disabled" : "active" })}
            className="rounded-full border border-line px-2.5 py-1 text-muted hover:border-amber hover:text-amber disabled:opacity-40"
          >
            {user.status === "active" ? "Disable" : "Enable"}
          </button>
          <button type="button" disabled={busy || isSelf || isLastOwner} onClick={remove} className="rounded-full border border-line px-2.5 py-1 text-danger hover:border-danger disabled:opacity-40">Delete</button>
        </div>
      </td>
    </tr>
  );
}

export function UsersManager({ initialUsers, me }: { initialUsers: UserDto[]; me: SessionUser }) {
  const [users, setUsers] = useState<UserDto[]>(initialUsers);
  const [slip, setSlip] = useState<{ email: string; password: string } | null>(null);
  const canManage = can(me.role, "users:manage");
  const owners = users.filter((u) => u.role === "owner" && u.status === "active").length;

  function upsert(u: UserDto) { setUsers((prev) => prev.some((p) => p.id === u.id) ? prev.map((p) => (p.id === u.id ? u : p)) : [...prev, u]); }
  function drop(id: string) { setUsers((prev) => prev.filter((p) => p.id !== id)); }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold text-cream">Users</h1>
      <p className="mt-1 text-sm text-muted">Team access — role decide karta hai kaun kya kar sakta hai.</p>

      {slip && <TempSlip email={slip.email} password={slip.password} onClose={() => setSlip(null)} />}

      {canManage && (
        <section className="mt-6">
          <AddUserForm onCreated={(u, pw) => { upsert(u); setSlip({ email: u.email, password: pw }); }} />
        </section>
      )}

      <section className="mt-6 overflow-x-auto rounded-2xl border border-line bg-ink-2 p-2">
        <table className="w-full text-left">
          <thead>
            <tr className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              <th className="px-3 py-2">User</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              canManage
                ? <UserRow key={u.id} user={u} me={me} owners={owners} onChange={upsert} onRemove={drop} onReset={(email, password) => setSlip({ email, password })} />
                : (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-3 py-3"><p className="text-sm text-cream">{u.name}</p><p className="font-mono text-[11px] text-muted">{u.email}</p></td>
                    <td className="px-3 py-3 text-xs text-amber">{ROLE_LABEL[u.role]}</td>
                    <td className="px-3 py-3 text-xs text-muted">{u.status}</td>
                    <td />
                  </tr>
                )
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Live verify (full RBAC matrix)** — as Owner: add an Editor and a
  Viewer (temp-password slip appears; copy it). Log in as the Editor in a private
  window using the temp password → forced change → works; Editor sees no Users
  link, can edit leads/clients but Delete/Reveal buttons/calls are refused (403).
  Back as Owner: change the Editor to Admin, disable then enable them, reset their
  password (new slip), try to delete the only Owner (yourself) → blocked with the
  last-owner message. Confirm `audit` rows for each with `actor`.
- [ ] **Step 4: `npx tsc --noEmit && npm run lint`** → clean.
- [ ] **Step 5: Commit** — `feat(admin): users management UI (roles, status, reset, delete)`.

---

### Task 16: remove legacy auth + finalize tests

**Files:**
- Modify: `lib/admin-auth.ts` (delete `makeSessionToken`, `verifySessionToken`,
  `passwordMatches` — now unused)
- Modify: `lib/admin-auth.test.ts` (delete the tests for the removed functions;
  keep the `makeUserToken`/`readUserToken` tests)
- Modify: `lib/api-utils.ts` (delete `requireAdmin`), `lib/admin/guard.ts` (delete
  `requireAdminPage`)

- [ ] **Step 1: Confirm no references remain** — from `website/`, grep for each
  symbol to ensure nothing imports it:

```sh
grep -rn "requireAdmin\b\|requireAdminPage\|makeSessionToken\|verifySessionToken\|passwordMatches" app lib proxy.ts
```
Expected: only the definitions themselves (which we are about to delete). If a
call site remains, it was missed in Task 12/13 — fix it first.

- [ ] **Step 2: Delete the four legacy functions** and the three
  now-obsolete tests in `admin-auth.test.ts` (the `makeSessionToken` /
  `verifySessionToken` / `passwordMatches` cases). Keep `SECRET`, and the
  `makeUserToken`/`readUserToken` cases.
- [ ] **Step 3: `npx tsc --noEmit && npm run lint && npm test`** → all green
  (tsc proves there are no dangling references).
- [ ] **Step 4: Commit** — `refactor(admin): drop single-password legacy auth`.

**Phase 4 verify:** full RBAC matrix works live; tsc/lint/test green; no legacy
auth symbols remain.

---

## Phase 5 — Docs + final verification

### Task 17: README + env docs

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** Rewrite the `/admin` security section to describe: the four
  roles + the permission matrix (copy §5.2 of the spec); the env-seeded first-run
  Owner flow (`OWNER_EMAIL` + `ADMIN_PASSWORD`, forced first change, ADMIN_PASSWORD
  removable afterward with `SESSION_SECRET` set); the break-glass recovery (empty
  the `users` collection to re-seed from env); scrypt at rest + OWASP fallback note;
  per-user `sessionEpoch` instant revocation; owner-reset temp passwords.
- [ ] **Step 2:** Update the env table: add `OWNER_EMAIL`; note `SESSION_SECRET`
  is recommended-required in prod; note the login "id" is now an email.
- [ ] **Step 3:** Update the login copy line ("Staff only" form now takes email +
  password) and the deploy checklist (`OWNER_EMAIL`, first login → forced change).
- [ ] **Step 4: Commit** — `docs(admin): roles, bootstrap, break-glass, env vars`.

### Task 18: final green + QA matrix

- [ ] **Step 1:** From `website/`: `npx tsc --noEmit && npm run lint && npm test`
  (sequential; one solo re-run of any flaky suite before treating a failure as real).
- [ ] **Step 2:** Live QA against local mongod, one pass per role (Owner, Admin,
  Editor, Viewer): confirm nav visibility, allowed/blocked actions, forced change,
  reset flow, last-owner guard, disable→instant logout (bump epoch → next request
  401/redirect). Drop the scratch DB when done.
- [ ] **Step 3:** Adversarial review (`/adversarial-review`) on the full diff —
  reviewers read-only; arbiter verifies any finding against the code/OWASP before
  a fix lands.
- [ ] **Step 4:** Report the evidence (commands + output) and stop; do NOT deploy
  without the owner's go-ahead.

---

## Self-review (author checklist — done)

- **Spec coverage:** User model (§4.1)→T6; Audit actor (§4.2)→T9; RBAC (§5)→T1;
  scrypt (§6)→T2; token+epoch (§7)→T4/T7; enforcement (§8)→T10/T12/T13; per-route
  map (§8.1)→T12 table; bootstrap (§9)→T8; login/throttle/audit (§10)→T3/T10;
  owner reset (§11)→T7/T14; UI (§12)→T11/T13/T15; back-compat (§13)→T10 note+T18;
  env (§14)→T17; security (§15)→spread; testing (§16)→T1-4 + live legs; file
  inventory (§17)→matches. All covered.
- **Placeholder scan:** no TBD/TODO; every code step has real code; the T12 "edit
  recipe + exact table" spells out each of the 8 files precisely (not "similar to").
- **Type consistency:** `Authed`, `SessionUser`, `UserDto`, `UserOpError`, `Role`,
  `Permission` names match across repo, api-utils, guard, routes, UI; `verifyLogin`
  / `authenticateSession` / `changeOwnPassword` return shapes are consumed exactly
  as declared in T10/T11.
