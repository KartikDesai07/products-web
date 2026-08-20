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
