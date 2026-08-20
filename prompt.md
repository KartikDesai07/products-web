# prompt.md — paste this into a FRESH Claude Code session (opened in this folder)

You are taking over a **standalone** project: a Next.js 16 marketing website +
SaaS admin back office for a white-label restaurant/cafe **POS product**
(placeholder brand "TezPOS"). It was developed elsewhere and handed to me as a
zip; I've unzipped it and I'm keeping it **on its own** (not inside any monorepo).
I want you to set up your own working context (so I don't have to configure
`.claude/` and memory by hand), verify it runs, and then help me commit + deploy.

Do these steps in order. Ask me before anything destructive or anything that
sends data to an external service.

## Step 1 — Read the handoff (single source of truth)
Read **`HANDOFF.md`** in this folder top-to-bottom. It has the full project
overview, every major decision + ruling, architecture, security model, complete
env-var list, data model, deploy checklist, and the accepted risks / open TODOs.
Also skim `README.md`, `docs/specs/`, and `docs/plans/` for the RBAC deep-dive.
Do not change any source yet.

## Step 2 — Set up project instructions (`CLAUDE.md`)
This folder has a `CLAUDE.md` that only contains `@AGENTS.md` (an auto-generated
Next.js-16 warning). **Keep that import** but expand `CLAUDE.md` into real project
instructions. Write `CLAUDE.md` with this content (keep it accurate to HANDOFF.md):

```markdown
# CLAUDE.md — TezPOS website + admin (standalone)

@AGENTS.md

Standalone Next.js 16 marketing site + `/admin` SaaS back office for a white-label
cafe/restaurant POS. Brand "TezPOS" is a PLACEHOLDER — it lives in `lib/site.ts`
(`SITE.brand`); never hardcode a cafe name anywhere else. HANDOFF.md is the full
project memory — read it before non-trivial work.

## Hard rules
- TypeScript strict: no `any`, no `@ts-ignore` without a comment. API envelope
  everywhere: `{success:true,data}` / `{success:false,error}`. No `console.*` in
  `lib/**` or `app/**`. Named constants (no magic numbers). ~300 lines/file.
- **NEVER `next build` just to typecheck** — it OOMs a low-RAM box. Use
  `npx tsc --noEmit` + `npm run lint` + `npm test`.
- Secrets never in code/logs/errors/`NEXT_PUBLIC_*`. `.env.local` is gitignored —
  never commit it. Production secrets live only in the host (Vercel) env.
- Next.js 16: middleware is `proxy.ts`; `cookies()`/route `params` are async.
  Mongoose 9: `QueryFilter` (not `FilterQuery`). Atlas M0 limits are architecture
  (512MB, ~500 conns, no backups) — one cached connection, no per-request connects.
- Tests live under `lib/**/*.test.ts` and import siblings with a `.ts` extension
  (the raw `node --test` runner can't resolve `@/` value-imports).

## Commands
`npm install` · `npm run dev` (http://localhost:3000) · `npx tsc --noEmit` ·
`npm run lint` · `npm test`

## Where things live
`app/` (marketing pages + `admin/` + `api/`), `components/`, `lib/` (models, repos,
rbac, password, admin-auth, vault, ...), `proxy.ts` (edge auth gate),
`docs/specs` + `docs/plans` (RBAC design). See HANDOFF.md §4 for the full map.

## Safety
Ask before: any `git push`/remote write, deleting data you didn't create, changing
env vars, or sending any project content to an external service.
```

## Step 3 — Set up memory (so future sessions stay grounded)
Create a `.claude-memory/` folder with a `MEMORY.md` index and one memory note.
Distill the key durable facts from HANDOFF.md — do NOT copy the whole file. Write:

- `.claude-memory/MEMORY.md` — a short index, one line per note, e.g.:
  ```
  # Memory index
  - [project-state](project-state.md) — TezPOS website+admin: RBAC, manual lead entry, visit rollups; env vars; deploy pending
  ```
- `.claude-memory/project-state.md` — a focused note capturing: what the project is;
  the non-obvious facts (visits are `VisitDay`/`PageDay` rollups — the old `Visit`
  model is GONE; `LEAD_STATUSES` is canonical in `lib/leads.ts`; DB layer is verified
  live-only because `node --test` can't resolve `@/`); the env vars needed
  (`MONGODB_URI`, `OWNER_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `VAULT_KEY`);
  the accepted risks from HANDOFF.md §11; and that deploy (Vercel + Atlas) is the
  next step. Keep it tight.

## Step 4 — Verify it runs
- `npm install`.
- Confirm a `.env.local` exists (it was shipped in the zip with a **local dev**
  MongoDB URL + fresh dev keys — for local running only). It points at
  `mongodb://127.0.0.1:27017/tezpos`, so I need a local MongoDB running on 27017
  (or tell me and we'll switch `MONGODB_URI` to my Atlas cluster).
- `npx tsc --noEmit` && `npm run lint` && `npm test` — all should be green.
- `npm run dev`, then open `/admin` → log in with the `OWNER_EMAIL` +
  `ADMIN_PASSWORD` from `.env.local` → it will force a password change → confirm the
  dashboard, leads, users, and analytics pages load.

## Step 5 — Then help me
Summarize the project state back to me in a few lines, then help me with the next
step I ask for — most likely: initialize git + first commit, and **deploy to Vercel
+ Atlas M0** (HANDOFF.md §10 has the checklist). Generate fresh production secrets
for Vercel (do NOT reuse the dev keys from `.env.local`).
