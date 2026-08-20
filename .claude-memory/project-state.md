# TezPOS website + admin — project state

## What it is
Standalone Next.js 16 marketing site + `/admin` SaaS back office for a white-label
cafe/restaurant POS. Self-contained (own `package.json`/lockfile/`node_modules`) —
developed in a monorepo but NOT a workspace member. `HANDOFF.md` is the full
project memory; `docs/specs` + `docs/plans` hold the RBAC deep-dive.

Brand "TezPOS" is a **placeholder** — it lives only in `lib/site.ts` (`SITE.brand`).
Never hardcode a cafe name anywhere else.

## Non-obvious facts (the ones that bite)
- **Visits are rollups, not per-pageview.** `VisitDay` (productKey, vid, day) +
  `PageDay` (productKey, day, path), two `$inc` upserts per hit in
  `lib/repos/stats.ts`. The old per-hit `Visit` model is **GONE** — don't look for
  `lib/models/visit.ts`. Old `visits` docs age out via their own TTL (clean cutover).
  `vid` = stable per-device UUID in localStorage (`tez-vid`); `day` = Asia/Kolkata.
- **`LEAD_STATUSES` is canonical in `lib/leads.ts`** (re-exported by
  `lib/admin/types.ts`) — because the raw `node --test` runner can't resolve a `@/`
  value-import from `leads.test.ts`.
- **The DB layer is verified live-only.** `node --experimental-strip-types` can't
  resolve the `@/` alias in DB-touching modules and there's no `tsx`, so DB/RBAC
  route verification was done against a scratch mongod (multi-role BFLA matrix).
  Only the pure libs (rbac, password, admin-auth token, login-throttle, leads
  validation, vault) have node:test unit tests — 46 tests, all green.
- **Auth is permission-strings, never role names.** `proxy.ts` is a coarse edge gate
  (signature+expiry only, no DB); the Node layer is authoritative. Per-user
  `sessionEpoch` in the cookie gives instant revocation.
- **Above-the-fold uses CSS entrance animations**, not framer-motion `initial`
  opacity — the latter bakes `opacity:0` into SSR HTML and the page is blank until
  hydration. Don't reintroduce it above the fold.

## Local build environment (learned 2026-08-20)
- Box has ~7.7GB RAM with ~1.4GB free. **`npx tsc --noEmit` OOMs at V8's default
  2GB heap** — run it with `NODE_OPTIONS=--max-old-space-size=1400`, which makes V8
  GC earlier instead of growing into memory that isn't there. `next build` for
  typechecking is still forbidden.
- A fresh unzip has no `.next/`, so the Next-16-generated globals `PageProps` /
  `LayoutProps` (referenced by `app/layout.tsx` + `app/blog/[slug]/page.tsx`) don't
  exist and tsc reports TS2304. Fix: **`npx next typegen`** once. Not a code bug.
- `npm install` can fail `ENOTEMPTY` pruning hoisted `sharp` wasm fallbacks while
  the VSCode TS server holds `node_modules/next`. The tree is still complete —
  verify with `npm ls --depth=0` rather than deleting `node_modules`.

## Environment variables
`MONGODB_URI`, `OWNER_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `VAULT_KEY`
(optional: `VAULT_KEY_VERSION`, and the `NEXT_PUBLIC_TURNSTILE_SITE_KEY` +
`TURNSTILE_SECRET` pair — set both or neither).

`.env.local` ships **dev-only** values pointing at `mongodb://127.0.0.1:27017/tezpos`
and is gitignored. **Production secrets must be freshly generated in Vercel — never
reuse the dev keys.** First login at `/admin` uses `OWNER_EMAIL` + `ADMIN_PASSWORD`
and forces a password change; env creds are inert once any user exists.

## Accepted risks (HANDOFF.md §11 — documented, not bugs)
- Two-upsert visit write is non-atomic → cosmetic counter drift only, no corruption.
- device/lang is last-write-wins per device-day.
- `conversionPct` can exceed 100% over long horizons (VisitDay has a 365-day TTL,
  Lead has none).
- Login has a residual ~35ms timing edge. **Do NOT "fix"** it with a dummy DB write
  per unknown email — that's an unbounded-write DoS, a worse gap.
- Single-instance in-memory rate limits; stateless sessions (a stolen token lives
  until expiry or the next epoch bump); `/api/leads` intentionally open cross-origin.

## Where things stand
Code is complete and green (tsc + lint + 46 tests). **Next step: git init + first
commit, then deploy to Vercel + Atlas M0** — checklist in HANDOFF.md §10. Before
real traffic: delete any dev-era `data/*.ndjson` (PII) and set the final
`SITE.brand`.
