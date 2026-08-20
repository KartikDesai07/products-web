# Admin User Management + RBAC + First-Run Bootstrap — Design

Date: 2026-08-20
Project: `website/` (standalone Next.js 16 marketing site + `/admin` SaaS back office)
Status: Approved design → to be turned into an implementation plan.

## 1. Problem & goal

The admin panel is currently gated by a **single `ADMIN_PASSWORD` env var**.
The session cookie is a stateless `expiry.signature` HMAC that carries **no
identity** — every logged-in person is an anonymous "admin", and the audit log
can only attribute events to an IP.

We want a proper SaaS back-office auth model:

1. **Multi-user with role-based access control (UAC/RBAC)** — named roles backed
   by permission strings, checked on every route (OWASP Authorization guidance:
   deny-by-default, check the *specific* permission per request, not the role
   name — defends against BFLA/BOLA).
2. **A secure first-run bootstrap** ("default one-time id/password") — the first
   Owner is seeded from env on first run and **forced to change the password on
   first login**; env creds only ever *seed*, never a standing login.

## 2. Decisions (locked)

| # | Decision | Choice |
|---|---|---|
| Roles | Role taxonomy | **Owner / Admin / Editor / Viewer** (4 fixed roles, permission-backed) |
| Bootstrap | First-run admin | **Env-seeded Owner + forced first-change**, one-time consume |
| Data access | Visibility model | **Role-gated, shared data** (function-level only; NO per-record assignment) |
| Reset | Password reset | **Owner resets to a temp password**; user must change on next login (no email dependency) |
| Session | Revocation model | **Stateless cookie + per-user `sessionEpoch`** (1 DB read/request; instant revoke) |

## 3. Non-goals / out of scope

- No per-record ownership/assignment (BOLA scoping) — everyone with `read` sees
  all rows. (Revisit if the team grows beyond a handful.)
- No email-based self-serve reset — no email provider is wired.
- No SSO/OAuth/2FA/magic-links.
- No `settings` resource — the website admin has no settings model today; not
  adding one. The permission taxonomy leaves room for it later.
- No custom per-user permission overrides — role is the only permission source.

## 4. Data model

### 4.1 New `User` model — `lib/models/user.ts`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `email` | string | **unique**, lowercased+trimmed; the login "id" |
| `name` | string | display name |
| `role` | `"owner"\|"admin"\|"editor"\|"viewer"` | single source of permissions |
| `passHash` | string | versioned scrypt string (§6); never leaves the server |
| `status` | `"active"\|"disabled"` | disabled users cannot log in; existing sessions killed via epoch |
| `mustChangePassword` | boolean | true for bootstrap seed + owner-reset temp passwords |
| `sessionEpoch` | number | bumped to invalidate all of this user's cookies (default 1) |
| `failedAttempts` | number | per-account throttle counter (default 0) |
| `lockedUntil` | number \| null | epoch ms; backoff window end |
| `lastLoginAt` | Date \| null | |
| `createdBy` | ObjectId \| null | who created this user (null for bootstrap seed) |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes: `{ email: 1 }` unique. No TTL.

DTO mapping (`lib/repos/users.ts`): `passHash` **never** included in any DTO
returned to a route/UI. A `UserDto` exposes: id, email, name, role, status,
mustChangePassword, lastLoginAt, createdAt.

### 4.2 `Audit` model extension — `lib/models/audit.ts`

Add an optional `actor` sub-object so events attribute to a user:

```
actor?: { userId: string; email: string }
```

Existing fields (`action`, `target`, `ip`, timestamps, 365-day TTL) unchanged.
`actor` is optional so pre-existing rows and the public/unauthenticated paths
(none write audit today) stay valid.

## 5. RBAC — `lib/rbac.ts`

Permissions are `resource:action` strings. Deny-by-default. A single constant
map is the only place roles gain power; routes check **permissions**, never role
names.

### 5.1 Permission taxonomy

```
leads:read     leads:write    leads:delete
clients:read   clients:write  clients:delete  clients:reveal
products:read  products:write products:delete
users:read     users:manage
audit:read
```

`clients:reveal` (decrypt a stored credential) is deliberately separate from
`clients:write` — an Editor may edit a client but must not reveal secrets.
`leads:delete` and `products:delete` are defined for completeness but have **no
route wired today** (no such endpoints exist); they are reserved, not dead
grants — no role check will pass for a route that doesn't exist.

### 5.2 Role → permission map

| Permission | Owner | Admin | Editor | Viewer |
|---|:-:|:-:|:-:|:-:|
| leads:read | ✅ | ✅ | ✅ | ✅ |
| leads:write | ✅ | ✅ | ✅ | — |
| leads:delete | ✅ | ✅ | — | — |
| clients:read | ✅ | ✅ | ✅ | ✅ |
| clients:write | ✅ | ✅ | ✅ | — |
| clients:delete | ✅ | ✅ | — | — |
| clients:reveal | ✅ | ✅ | — | — |
| products:read | ✅ | ✅ | ✅ | ✅ |
| products:write | ✅ | ✅ | ✅ | — |
| products:delete | ✅ | ✅ | — | — |
| users:read | ✅ | ✅ | — | — |
| users:manage | ✅ | — | — | — |
| audit:read | ✅ | ✅ | — | — |

### 5.3 Helpers

```ts
export type Role = "owner" | "admin" | "editor" | "viewer";
export type Permission = /* union of the strings above */;
export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>>;
export function can(role: Role, perm: Permission): boolean;   // status checked separately at the session layer
```

`can()` is pure (role + permission → boolean) so it is unit-testable as a
matrix. Account status/epoch are enforced at the session layer (§7), not here.

### 5.4 Invariants (enforced in `lib/repos/users.ts`)

- **Never zero Owners.** Deleting, disabling, or demoting the last remaining
  active Owner is rejected with a clear error.
- **No self-privilege games.** A user cannot change their own role or disable
  their own account (must be done by another Owner) — prevents accidental
  lock-in/out. (Changing your own *password* is allowed.)
- `users:manage` is required to create/edit/disable/delete/reset any user.

## 6. Password hashing — `lib/password.ts`

Node's built-in `crypto.scrypt` (no native dependency), OWASP Password Storage
parameters:

- `N = 2**17 (131072)`, `r = 8`, `p = 1`, `keylen = 64`, `maxmem = 256 MiB`
  (Node's 32 MiB default cap is too low for this N — set `maxmem` explicitly).
- 16-byte random salt per password.
- Versioned, self-describing format so params can evolve:
  `scrypt$1$<N>$<r>$<p>$<saltB64>$<hashB64>`
- `hashPassword(plain): Promise<string>` and `verifyPassword(plain, stored):
  Promise<boolean>` (constant-time compare via `crypto.timingSafeEqual`).

Vercel note: ~128 MiB scrypt work per login is fine for a handful of users;
OWASP's sanctioned fallback ladder (scrypt → bcrypt wf≥10) is documented in the
README as the escape hatch if function memory ever becomes tight.

## 7. Session + revocation — extend `lib/admin-auth.ts`

### 7.1 Token format

Cookie value becomes a signed, identity-bearing token:

```
<userId>.<epoch>.<expiryMs>.<hmacHex>
hmac = HMAC-SHA256(key, "<userId>.<epoch>.<expiryMs>")
```

`key` precedence (unchanged mechanism, clarified): `SESSION_SECRET` (hex/base64)
if set; else PBKDF2-from-`ADMIN_PASSWORD`. **Migration note:** once the owner
removes `ADMIN_PASSWORD` after bootstrap, `SESSION_SECRET` becomes required (or
cookies can't be verified) — README will state "set SESSION_SECRET in prod".

### 7.2 Verify flow (`lib/admin-auth.ts` + session layer)

1. Parse token, verify HMAC (constant-time) and expiry — this stays
   **edge-safe** (Web Crypto), so `proxy.ts` can do the coarse gate.
2. Node layer (`requireAuth`): load the user by `userId`; reject if user missing,
   `status !== "active"`, or `user.sessionEpoch !== token.epoch`. Returns the
   `User` (server object, incl. role) on success.

One Mongo read per authed request — negligible on M0 for a few users; no cache
(correctness/instant-revocation over micro-optimization).

### 7.3 Epoch bumps (instant revoke)

Increment `sessionEpoch` on: password change, owner password reset of the user,
role change, disable, and explicit "log out everywhere". A fresh login mints a
token with the current epoch.

## 8. Authorization enforcement (defense in depth)

- **`proxy.ts` (edge, coarse):** verifies signature+expiry only, redirects
  unauthenticated `/admin/*` → `/admin/login` and returns 401 JSON for
  `/api/admin/*`. Cannot read the DB, so it does NOT check epoch/status/perms —
  it's a fast reject, not the authority. Matcher unchanged.
- **Node layer (authoritative):** in `lib/api-utils.ts`
  - `requireAuth(): Promise<{ user } | Response>` — full session check (§7.2).
  - `requirePermission(perm): Promise<{ user } | Response>` — `requireAuth`
    then `can(user.role, perm)` → 403 envelope on failure.
  - `requireMutableSession()` — also enforces `!user.mustChangePassword`
    (mutating routes reject with a "must change password first" 403 until the
    forced change is done); the change-password + logout routes are exempt.
- **Page layer (`lib/admin/guard.ts`):** `requireUserPage(perm?)` returns the
  user (and redirects to `/admin/login`, to `/admin/account/password` when
  `mustChangePassword`, or to `/admin` with a not-authorized notice when the
  permission is missing).

### 8.1 Per-route permission mapping

| Route | Method | Guard |
|---|---|---|
| `/api/admin/login` | POST | public (throttled); DB-user auth |
| `/api/admin/login` | DELETE | `requireAuth` (logout self) |
| `/api/admin/account` | GET | `requireAuth` (own profile) |
| `/api/admin/account/password` | POST | `requireAuth` (change own password; exempt from mustChange block) |
| `/api/admin/products` | GET / POST | `products:read` / `products:write` |
| `/api/admin/products/[id]` | PATCH | `products:write` |
| `/api/admin/clients` | GET / POST | `clients:read` / `clients:write` |
| `/api/admin/clients/[id]` | PATCH / DELETE | `clients:write` / `clients:delete` |
| `/api/admin/clients/[id]/credentials` | POST / DELETE | `clients:write` |
| `/api/admin/clients/[id]/reveal` | POST | `clients:reveal` |
| `/api/admin/leads` | GET | `leads:read` |
| `/api/admin/leads/[id]` | PATCH | `leads:write` |
| `/api/admin/users` | GET / POST | `users:read` / `users:manage` |
| `/api/admin/users/[id]` | PATCH / DELETE | `users:manage` (+ invariants §5.4) |

Pages: `/admin` → `requireUserPage()` (any authed); `/admin/products` →
`products:read`; `/admin/clients` → `clients:read`; `/admin/leads` →
`leads:read`; `/admin/users` → `users:read`; `/admin/account` → any authed.

## 9. First-run bootstrap flow

`lib/bootstrap.ts` — `ensureBootstrapOwner()`, idempotent, called at the start
of the login flow (and dashboard load):

1. If the users collection is **non-empty**, do nothing (bootstrap already
   consumed — env creds are inert).
2. If empty AND `OWNER_EMAIL` + `ADMIN_PASSWORD` are set: create one Owner
   `{ email: OWNER_EMAIL, role: "owner", passHash: hash(ADMIN_PASSWORD),
   mustChangePassword: true, sessionEpoch: 1 }`.
3. If empty AND env missing: no seed; admin shows a setup slip instructing the
   owner to set `OWNER_EMAIL` + `ADMIN_PASSWORD` and reload.

First login uses `OWNER_EMAIL` + `ADMIN_PASSWORD`. Because `mustChangePassword`
is true, the owner is redirected to the forced-change screen and cannot use any
other admin function until a new password is set (Grafana/GitLab pattern, not
SonarQube's nag). After the change, `ADMIN_PASSWORD` no longer logs anyone in
(login is DB-based); it can be removed from the environment (keep
`SESSION_SECRET`).

**Break-glass recovery** (documented in README): if the Owner is locked out and
no other Owner exists, the operator (who controls Mongo) empties the `users`
collection; the next load re-seeds the Owner from env. This is the only recovery
path and requires DB access by design.

## 10. Login, throttling, audit

- **Login** (`app/api/admin/login/route.ts`): body `{ email, password }`.
  `ensureBootstrapOwner()` → look up active user by email → `verifyPassword` →
  on success set cookie (§7.1), update `lastLoginAt`, reset `failedAttempts`.
- **Throttling:** keep existing in-memory per-IP 5/15min *and* add per-account
  exponential backoff (`failedAttempts` → `lockedUntil`, capped, e.g. up to
  ~15 min; never permanent — avoids DoS-ing the Owner). Locked accounts return a
  generic "try again later" (no user-enumeration signal).
- **No user enumeration:** unknown email and wrong password return the same
  generic 401.
- **Audit actions (with `actor`):** `user.login` (success), `user.login_failed`,
  `user.locked`, `user.create`, `user.update`, `user.role_change`,
  `user.disable`, `user.enable`, `user.password_reset`, `user.password_change`,
  `session.revoke_all`. Existing actions (`credential.*`, `client.delete`) gain
  `actor`.

## 11. Password reset (owner-initiated)

`PATCH /api/admin/users/[id]` with a reset action → generate a random temp
password, `hash()` it, set `mustChangePassword: true`, bump `sessionEpoch`
(kills the user's live sessions). The **plaintext temp password is returned once**
in that authed response for the Owner to hand over, and never stored or logged.
The user logs in with it and is forced to set a new one.

## 12. UI

- **`/admin/users`** (guard `users:read`; mutations need `users:manage`): table
  (name, email, role, status, last login); add-user form (email, name, role →
  temp password shown **once** in a copyable slip); row actions: change role,
  enable/disable, reset password, delete — each hidden unless `users:manage`;
  last-Owner actions disabled with a tooltip.
- **`/admin/account`** (any authed): show own name/email/role; change-password
  form.
- **`/admin/account/password`** forced-change screen when `mustChangePassword`.
- **Nav / sidebar:** add a "Users" link visible only with `users:read`; all
  action controls across the admin reflect the user's permissions (UI hides what
  the server would refuse). Server enforcement is always authoritative — the UI
  is a convenience, never the gate.

## 13. Backward compatibility / migration

- Old single-password cookies (`expiry.signature`, no userId) fail the new
  parser → every current session must log in once more. Acceptable for an admin.
- `SESSION_SECRET` unchanged; strongly recommended (README) so removing
  `ADMIN_PASSWORD` post-bootstrap doesn't break cookie verification.
- Admin now requires `MONGODB_URI` (it practically already did for leads/clients);
  without it the admin shows the existing setup slip.
- Public site + `/api/leads` + `/api/track` are untouched.

## 14. Environment variables

| Var | Status | Purpose |
|---|---|---|
| `OWNER_EMAIL` | **new** | login id for the bootstrap Owner (required to seed) |
| `ADMIN_PASSWORD` | reused | bootstrap Owner's seed password (min 8); inert after first user exists; removable post-bootstrap |
| `SESSION_SECRET` | reused | signs session cookies; recommended-required in prod |
| `MONGODB_URI`, `VAULT_KEY`, `VAULT_KEY_VERSION`, `TURNSTILE_*` | unchanged | as today |

## 15. Security considerations

- Deny-by-default; permission checked per route (BFLA defense) — UI hiding is
  never the control.
- Passwords hashed with scrypt (OWASP params); plaintext only transits the
  login/change/reset request bodies and the one-time reset response.
- Instant revocation via `sessionEpoch` on disable/role-change/password events.
- Generic auth errors (no user enumeration); per-account backoff + per-IP limit.
- Every auth/user event audited with actor; audit is read-only (`audit:read`),
  append-only (no write/delete permission exists).
- `passHash` never enters a DTO, log, or error message.
- Cookies stay httpOnly, `sameSite=strict`, secure in prod. Admin mutations keep
  the existing same-origin `Origin` check (CSRF depth).

## 16. Testing (node:test, existing `lib/**/*.test.ts` pattern)

- `password.test.ts` — hash→verify roundtrip; wrong password rejected; tampered
  stored string rejected; format is versioned/parseable.
- `rbac.test.ts` — `can()` full role×permission matrix (every cell in §5.2);
  unknown permission denied.
- `admin-auth.test.ts` (extend) — token encode/decode with userId+epoch; expiry
  reject; epoch-mismatch reject; signature-tamper reject.
- `users.repo.test.ts` (fake port / in-memory) — last-Owner invariant blocks
  demote/disable/delete; self-role-change blocked; bootstrap seeds exactly once
  (idempotent on non-empty collection).
- Throttle/backoff logic unit-tested where extractable.

## 17. File inventory

**New**
- `lib/models/user.ts`
- `lib/repos/users.ts`
- `lib/rbac.ts`
- `lib/password.ts`
- `lib/bootstrap.ts`
- `app/admin/users/page.tsx` + a `components/admin/users-manager.tsx`
- `app/admin/account/page.tsx`, `app/admin/account/password/page.tsx`
- `app/api/admin/users/route.ts`, `app/api/admin/users/[id]/route.ts`
- `app/api/admin/account/route.ts`, `app/api/admin/account/password/route.ts`
- tests listed in §16

**Modified**
- `lib/admin-auth.ts` (identity+epoch token, verify returns claims)
- `lib/api-utils.ts` (`requireAuth`, `requirePermission`, `requireMutableSession`)
- `lib/admin/guard.ts` (`requireUserPage(perm?)` returns user)
- `lib/models/audit.ts`, `lib/repos/audit.ts` (+`actor`, new actions)
- `proxy.ts` (unchanged matcher; still coarse — note mustChange handled in node layer)
- `app/admin/login/page.tsx` (email + password)
- `app/api/admin/login/route.ts` (DB-user auth, bootstrap, backoff, audit actor)
- every `app/api/admin/**` route (swap `requireAdmin()` → `requirePermission(...)`)
- every `app/admin/**` page (swap `requireAdminPage()` → `requireUserPage(perm)`)
- nav/sidebar (Users link + permission-gated visibility)
- `README.md` (roles table, bootstrap flow, break-glass, env vars, scrypt note)

## 18. Open risks

- scrypt memory on Vercel under concurrent cold starts (mitigation: few users;
  documented fallback ladder).
- Per-instance in-memory IP throttle is not shared across lambdas (accepted,
  same as today; per-account backoff lives in the DB and *is* shared).
