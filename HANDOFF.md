# HANDOFF.md — Project memory & decisions (single source of truth)

> This one file captures **what this project is, every major decision, the full
> architecture, security model, env vars, data model, deploy steps, and the
> accepted risks / open TODOs.** Read it top-to-bottom before changing anything.
> A companion `prompt.md` sits next to this file — paste it into a fresh Claude
> Code session (opened in this folder) to auto-set-up `.claude/` + memory.

---

## 1. What this is

A **standalone** marketing website + **SaaS admin back office** for a white-label
restaurant/cafe **POS product**. The public site sells the POS; the `/admin` panel
is a multi-product control center (leads pipeline, clients + encrypted credential
vault, products registry, analytics, and multi-user access control).

- **Brand is a placeholder.** The public name "TezPOS" is NOT final — it lives in
  `lib/site.ts` (`SITE.brand` + contact details). Change it there and it updates
  everywhere (nav, footer, metadata, form slip, pricing). **Never hardcode a cafe
  name** anywhere else.
- This folder is **self-contained** — it was developed inside a monorepo but is
  NOT a workspace member. It has its own `package.json`, lockfile, and
  `node_modules`. Nothing outside this folder is needed.

---

## 2. Quick start

```sh
# 1. install
npm install

# 2a. public site only (admin shows a setup slip):
npm run dev                      # http://localhost:3000

# 2b. full (admin panel live) — set env first (see §8):
#     MONGODB_URI, OWNER_EMAIL, ADMIN_PASSWORD, SESSION_SECRET, VAULT_KEY
#     put them in .env.local (gitignored) OR export inline, then:
npm run dev

# 3. verify (ALWAYS before shipping)
npx tsc --noEmit                 # typecheck — NEVER `next build` to typecheck (OOMs on low-RAM)
npm run lint                     # eslint
npm test                         # node:test unit suites (rbac, password, token, leads, vault, ...)
```

**First login:** with `OWNER_EMAIL` + `ADMIN_PASSWORD` set, open `/admin` → log in
with that email + password → you are **forced to set a new password** → you're in.
After that, `ADMIN_PASSWORD` no longer logs anyone in (keep `SESSION_SECRET`).

---

## 3. Tech stack & machine constraints

| Thing | Value |
|---|---|
| Framework | **Next.js 16.3.1** (App Router). **`proxy.ts`** is the middleware (Next 16 renamed `middleware.ts` → `proxy.ts`). `cookies()`/`params` are async (`await`). |
| UI | React 19.2.8, Tailwind v4, `motion` v13 (framer-motion successor), lucide-react |
| DB | **Mongoose 9.9.3** (note: v9 renamed `FilterQuery` → `QueryFilter`). MongoDB / Atlas **M0** (512MB, no backups, ~500 conns). |
| Validation | Zod v4 (API routes) + hand-rolled shared validators in `lib/leads.ts` |
| Tests | `node --test --experimental-strip-types "lib/**/*.test.ts"` — **test files must live under `lib/` and import siblings with a `.ts` extension** (e.g. `from "./rbac.ts"`); the raw runner can't resolve `@/` value-imports. |
| Auth crypto | Web Crypto (HMAC cookies, edge-safe) + Node `crypto.scrypt` (password hashing) — **no native deps**. |

**Hard rules kept throughout:** TypeScript strict (no `any`, no `@ts-ignore`
without a comment); API envelope everywhere `{success:true,data}` /
`{success:false,error}`; no `console.*` in `lib/**` or `app/**`; no secrets in
code/logs/errors or `NEXT_PUBLIC_*`; named constants (no magic numbers);
`~300` lines/file guideline. **Never `next build` just to typecheck** — it OOMs a
low-RAM box; use `npx tsc --noEmit`.

---

## 4. Repo structure

```
app/
  (marketing pages)/          landing, features, qr-menu, pricing, demo, blog
  admin/                      dashboard, leads, products, clients, users, account, login
  api/
    leads/route.ts            PUBLIC lead intake (x-product-key), anti-fake layered
    track/route.ts            PUBLIC visit beacon (rate-limited)
    admin/**                  session-gated CRUD (leads, products, clients, users, account)
  layout.tsx, globals.css     cafe-at-night design system, CSS entrance anims
components/
  (marketing)                 hero, nav, pickup-line, receipt-demo, blog kit, ...
  admin/                      shell, dashboard tiles, *-manager.tsx, trend-chart, ...
lib/
  db.ts                       cached Mongoose connection (M0-safe pool, lazy URI)
  admin-auth.ts               HMAC identity cookie (userId.epoch.expiry.sig), edge-safe
  api-utils.ts                envelope, requireAuth/requirePermission/requireMutableSession
  admin/guard.ts              requireUserPage / requireAccountPage (page-level gates)
  rbac.ts                     roles + permission strings + can() (client-safe, pure)
  password.ts                 scrypt hashing (OWASP params)
  login-throttle.ts           per-account exponential backoff (pure)
  bootstrap.ts                first-run Owner seeding
  vault.ts                    AES-256-GCM credential vault (AAD-bound, versioned keys)
  leads.ts                    shared lead validators (public + admin) + canonical LEAD_STATUSES
  lead-guard.ts               server-only anti-fake (MX/A DNS, honeypot, Turnstile)
  rate-limit.ts               in-memory fixed-window limiter
  models/                     user, product, client, lead, visit-day, page-day, audit
  repos/                      users, products, clients, leads, stats, audit (ALL queries + DTO mapping)
  admin/types.ts              client-safe DTOs + LeadStatus (re-exports from leads.ts)
proxy.ts                      coarse edge auth gate for /admin + /api/admin
docs/specs, docs/plans        the RBAC design spec + implementation plan
next.config.ts                security headers, serverExternalPackages: ["mongoose"], no-store on /admin
```

---

## 5. Features (what's built)

### Marketing site
Bilingual (**English default + Hindi/Hinglish toggle**, `lib/i18n.ts` localStorage
store; every component keeps a `COPY={en,hi}`). "Cafe at night" design system
(espresso dark ground, amber counter light, thermal-receipt paper as the signature
material). Pages: landing (hero receipt demo, features bento, QR-ordering showcase,
offline, pricing, steps, FAQ, lead form), /features, /qr-menu, /pricing, /demo,
/blog ("Counter Notes", Hinglish-only articles). Announcement **promo bar** ("first
100 cafes → 10% off", `PROMO` in `lib/site.ts`, `enabled:false` retires it).
Rotating cheeky **pick-up line** (7.5s hold). **Above-the-fold uses CSS entrance
animations** (`.enter-rise/.enter-drop/.enter-fade` in globals.css), NOT
framer-motion `initial` opacity — otherwise SSR ships `opacity:0` and the page is
**blank until JS hydrates**. Do NOT reintroduce framer-motion `initial` opacity on
above-the-fold elements. Below-the-fold scroll reveals stay framer-motion.

### Public lead intake — anti-fake (layered, `/api/leads`)
It's public (any product site POSTs to it), so: (1) per-IP rate limit; (2)
**honeypot** (`company` field → returns success, stores nothing); (3) strict
validation (`lib/leads.ts`: email syntax, fake-mobile heuristics, RFC-2606
placeholder domains, disposable-domain blocklist); (4) **MX/A deliverability**
(`lib/lead-guard.ts`, **fail-open** — a transient DNS blip never rejects a real
lead; only a definitively non-existent domain is blocked); (5) 24h duplicate
suppression per mobile+product; (6) **Cloudflare Turnstile** (opt-in — inert until
BOTH `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET` are set; set both or
neither).

### Admin — multi-user RBAC (the big one)
Replaced a single `ADMIN_PASSWORD` gate with **role-based access control**:

- **4 roles, permission-string backed** (`lib/rbac.ts`) — every route checks a
  *permission*, never a role name (OWASP: authorize the specific action, deny by
  default — defends BFLA/BOLA):

  | Permission | Owner | Admin | Editor | Viewer |
  |---|:-:|:-:|:-:|:-:|
  | leads:read / clients:read / products:read | ✅ | ✅ | ✅ | ✅ |
  | leads/clients/products :write | ✅ | ✅ | ✅ | — |
  | leads/clients/products :delete | ✅ | ✅ | — | — |
  | clients:reveal (decrypt a credential) | ✅ | ✅ | — | — |
  | audit:read | ✅ | ✅ | — | — |
  | users:read | ✅ | ✅ | — | — |
  | users:manage | ✅ | — | — | — |

- **First-run bootstrap:** first Owner seeded from `OWNER_EMAIL` + `ADMIN_PASSWORD`
  on first run (empty users collection), `mustChangePassword:true` → forced change
  on first login → env creds inert once any user exists (no replay).
- **Instant revocation:** per-user `sessionEpoch` embedded in the cookie; disabling
  a user, changing their role, or resetting/changing their password bumps the epoch
  → their existing cookies die on the next request.
- **Passwords:** scrypt (`lib/password.ts`, OWASP params `N=2^17, r=8, p=1,
  keylen=64`), versioned format `scrypt$1$...`.
- **Sessions:** HMAC-signed identity cookie `userId.epoch.expiry.sig`
  (`lib/admin-auth.ts`). Signing key = `SESSION_SECRET` (preferred) or PBKDF2 from
  `ADMIN_PASSWORD`. **`isSessionConfigured()` only reports ready when a VALID
  32-byte SESSION_SECRET or ADMIN_PASSWORD exists** — a malformed SESSION_SECRET
  fails loud instead of silently deriving a weak key.
- **Enforcement (defense in depth):** `proxy.ts` = coarse edge gate (signature +
  expiry only, no DB); the Node layer is authoritative — `requireAuth` /
  `requirePermission(perm)` / `requireMutableSession(perm)` (routes) and
  `requireUserPage(perm)` / `requireAccountPage` (pages). Mutating routes use
  `requireMutableSession` which also blocks until a forced password change is done.
- **Users UI:** `/admin/users` (Owner only) — add users (one-time temp password
  shown once), change role, enable/disable, reset password, delete. **Last-Owner
  and self-action guards** in `lib/repos/users.ts` (can't demote/disable/delete
  the last active Owner or yourself). `/admin/account` = every user changes own
  password. Nav hides controls a role can't use (UI is convenience; server always
  enforces).
- **Login hardening:** generic identical error + equalized timing for
  unknown-email / wrong-password / locked (no user enumeration); per-account
  exponential backoff (`lib/login-throttle.ts`, never a permanent lock) + per-IP
  limit; logout requires auth + same-origin. Every auth/user event is audited with
  the actor (`Audit` model).

### Admin — manual lead entry (new)
Admin can **create leads** (`POST /api/admin/leads`, `leads:write`) and **edit lead
core fields** (`PATCH /api/admin/leads/[id]` `fields` branch) — previously leads
only arrived via the public intake. Validation (`validateAdminLead` in
`lib/leads.ts`) is **lenient for the trusted admin**: name + mobile required,
email/city/pincode optional, and it deliberately **skips** the disposable/MX/
honeypot anti-fake (those are for untrusted public input). The Lead schema's
email/city/pincode are optional (`default:""`) to allow walk-in/phone leads.
Clients were already fully add/edit; added a `productKey` `<select>` to client edit.

### Admin — visit analytics as unique-device rollups (new)
**Storage cut, ~10-20x.** Old per-pageview `Visit` docs were replaced by two rollup
collections (`recordVisit` in `lib/repos/stats.ts` does two `$inc` upserts per hit):
- **`VisitDay`** (`lib/models/visit-day.ts`) — one doc per `(productKey, vid, day)`
  with a `views` counter. A device viewing 20 pages/day = **1 doc, not 20**.
- **`PageDay`** (`lib/models/page-day.ts`) — one doc per `(productKey, day, path)`
  for top-pages.
`day` = Asia/Kolkata `YYYY-MM-DD`; `ref` is no longer stored. `getOverviewStats`
recomputes every dashboard stat from the rollups (uniqueVisitors = distinct `vid`;
`days[].uniques` = distinct devices/day) and adds **`activeDevices7d`** and
**`newVsReturning`**. Dashboard shows all prior charts + an "Active devices (7d)"
tile + a "New vs returning devices" card; the trend's uniques series is labeled
"active devices". `vid` is a stable per-device UUID in localStorage (`tez-vid`).
The old `Visit` model file was **deleted** — don't look for it. Old `visits` docs
in Mongo age out via their own TTL (clean cutover, no destructive drop).

---

## 6. Key decisions & rulings (why things are the way they are)

- **RBAC = permission strings under fixed roles** (not role-name checks) — OWASP
  Authorization guidance; checked per route to defend BFLA/BOLA.
- **Bootstrap = env-seeded owner + forced first-change** (GitLab/Metabase pattern),
  NOT a static `admin/admin` default (SonarQube's cautionary anti-pattern).
- **Session revocation = per-user `sessionEpoch`** (OWASP-recommended middle ground
  vs. stateless-can't-revoke and a full server session store) — one cheap DB read
  per authed request on M0.
- **Data-access = role-gated shared data** (function-level only; no per-record
  ownership/BOLA scoping) — right for a small trusted team; revisit if it grows.
- **Password reset = Owner sets a temp password** (no email provider wired).
- **Login enumeration hardening:** one scrypt on every path (dummy hash on miss)
  and a uniform generic 401 — closes the timing + status enumeration channels.
- **Stale-epoch redirect loop fix:** the coarse `proxy.ts` must NOT bounce an
  authed-looking cookie off `/admin/login` (it can't check the epoch), else a
  revoked cookie loops forever. So the login page renders even for a signature-valid
  cookie; the Node layer is the authority.
- **Last-Owner race:** `adminSetRole/Status/Delete` use an apply-verify-rollback
  guard (write, re-check total active owners, roll back / restore if it hit zero) —
  mongod-agnostic (a transaction would need a replica set the local dev mongod may
  lack).
- **Visits redesign:** device-day + page-day rollups; **clean cutover** (retire old
  per-hit writes, old data ages out); reports = current charts + daily-active-devices
  + new-vs-returning.
- **`LEAD_STATUSES` canonical in `lib/leads.ts`** (re-exported by
  `lib/admin/types.ts`) — because the raw `node --test` runner can't resolve a `@/`
  value-import in `leads.test.ts`.
- **Verification is live-only for the DB layer** (multi-role QA + BFLA + invariants
  against a scratch mongod) because plain `node --experimental-strip-types` can't
  resolve the `@/` alias in DB-touching modules and there's no `tsx`; the pure libs
  (rbac/password/token/throttle/lead-validation) DO have node:test unit tests.

---

## 7. Security model (summary)

- httpOnly, `sameSite=strict`, secure-in-prod session cookie; HMAC-signed +
  constant-time verified + expiry checked; per-user epoch for instant revoke.
- Passwords: scrypt at rest; plaintext only transits login/change/reset bodies and
  the one-time reset response; `passHash` never enters a DTO/log/error.
- Client credentials (the vault): AES-256-GCM, AAD-bound to client+credential id,
  versioned keys with a key-check-value; plaintext only in the authed,
  rate-limited, no-store `/reveal` response; every reveal is audited.
- Admin mutations require a same-origin `Origin` header (CSRF depth). `/admin` is
  `noindex` + robots-disallowed. Security headers in `next.config.ts`.
- Accepted risks: single-instance in-memory rate limits; stateless sessions (logout
  clears the cookie; a stolen token lives until expiry — rotate
  `ADMIN_PASSWORD`/`SESSION_SECRET` or bump the user's epoch to revoke); `/api/leads`
  intentionally open cross-origin (ingest key only tags writes).

---

## 8. Environment variables

| Var | Required? | Purpose |
|---|---|---|
| `MONGODB_URI` | prod: yes | Atlas M0 / mongod connection. Without it the public site works; admin shows a setup slip. |
| `OWNER_EMAIL` | to seed | Login id (email) for the bootstrap Owner. |
| `ADMIN_PASSWORD` | to seed | Bootstrap Owner's seed password (min 8). Inert after the first user exists; removable post-bootstrap. |
| `SESSION_SECRET` | recommended (required once `ADMIN_PASSWORD` removed) | Signs session cookies — 32 bytes, `openssl rand -base64 32`. |
| `VAULT_KEY` | for credential vault | 32-byte key for the client credential vault. Without it, credential add/reveal is disabled. |
| `VAULT_KEY_VERSION` | optional | Key rotation version (default 1; keep old `VAULT_KEY_V<n>` when rotating). |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET` | optional | Cloudflare Turnstile on the public lead form. **Set both or neither.** |

Put them in `.env.local` locally (gitignored) and in Vercel → Project → Environment
Variables for deploys. **Secrets must never be committed or zipped.**

---

## 9. Data model (MongoDB collections)

- **users** — `email` (unique), name, role, `passHash` (scrypt), status, `mustChangePassword`, `sessionEpoch`, failedAttempts, lockedUntil, lastLoginAt, createdBy.
- **products** — key (slug), name, websiteUrl, `ingestKey`, active.
- **clients** — productKey, name, phone, email, city, notes, active, `credentials[]` (each `secretEnc` = vault ciphertext, never plaintext).
- **leads** — productKey, name, mobile, email, city, pincode, status, notes[], sourcePath (`"admin"` for manual entries), timestamps.
- **visitdays** — (productKey, vid, day) unique, device, lang, `views`, createdAt (365-day TTL).
- **pagedays** — (productKey, day, path) unique, `views`, createdAt (365-day TTL).
- **audits** — action, target, ip, `actor{userId,email}`, createdAt (1-year TTL).

---

## 10. Deploy checklist (Vercel + Atlas M0)

1. Atlas M0 → create DB user + allow Vercel egress (0.0.0.0/0 with a strong
   password is the M0-typical setup) → get `MONGODB_URI`.
2. Vercel → Project → Environment Variables: `MONGODB_URI`, `OWNER_EMAIL`,
   `ADMIN_PASSWORD`, `SESSION_SECRET`, `VAULT_KEY` (+ Turnstile pair if used).
3. Deploy. Open `/admin` → log in with `OWNER_EMAIL` + `ADMIN_PASSWORD` → complete
   the forced password change → you're the Owner. (Optionally remove
   `ADMIN_PASSWORD` from env afterward; keep `SESSION_SECRET`.)
4. Register products in `/admin/products`, add team users in `/admin/users`.
5. **Before real traffic:** delete any dev-era `data/*.ndjson` files (they're the
   file-fallback dev sink and may hold PII). Set `SITE.brand` in `lib/site.ts` to
   the final product name.
6. Break-glass recovery: if the Owner is locked out and no other Owner exists,
   empty the `users` collection in Mongo — the next load re-seeds from env.

---

## 11. Accepted risks, residuals & open TODOs

**Accepted (documented, not bugs):**
- Two-upsert visit write is non-atomic → cosmetic counter drift only if a transient
  DB error hits the second upsert (no corruption).
- device/lang is last-write-wins per device-day (only matters if a device switches
  device/lang within one IST day).
- `conversionPct` can exceed 100% over long horizons (VisitDay has a 365-day TTL;
  Lead has none).
- Login has a residual ~35ms timing edge (a real active account does one extra DB
  write the miss path skips) — NOT closed because the clean fix would need a dummy
  DB write per unknown email (an unbounded-write DoS, a worse gap). Don't "fix" it
  that way.

**Residual cleanups (optional, low priority):**
- `components/admin/leads-manager.tsx` is ~437 lines (> the ~300 guideline) — the
  new pieces were already extracted; splitting the pre-existing notes/status code
  is a safe follow-up.
- `LEAD_PRODUCT_KEY_RE` (leads.ts) and `KEY_RE` in the products/clients routes are
  identical but separate — an optional dedup + a parity-pin test would catch drift.

**Not done / natural next steps:**
- Deploy (Vercel + Atlas) — the whole point of this handoff.
- Optional: lead notifications (email/WhatsApp) — needs an external provider, so
  confirm the "no external services without approval" stance first.
- Optional: lead CSV export, richer reporting.

---

## 12. How this was built (context)

Built with Claude Code across two sessions (2026-08). The admin RBAC feature has a
full **design spec** (`docs/specs/2026-08-20-admin-users-rbac-design.md`) and
**implementation plan** (`docs/plans/2026-08-20-admin-users-rbac.md`) — read those
for the RBAC deep dive. Everything was verified with per-slice code reviews +
live QA against a scratch mongod (multi-role BFLA matrix, invariants, forced-change
flow, rollup dedup, dashboard render on desktop + mobile). Test suite green, tsc &
lint clean. It was intentionally left **uncommitted** — this zip is the handoff to
commit + deploy from a clean environment.
