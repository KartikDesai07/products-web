# POS marketing website

Standalone Next.js marketing site for the POS product — lives in the monorepo
folder but is **not** an npm workspace member (root globs are `apps/*` and
`packages/*` only). It has its own `node_modules` and lockfile.

## Pages

| Route | What |
|---|---|
| `/` | Landing — hero receipt demo, features bento, QR ordering showcase, offline, pricing, steps, FAQ, lead form |
| `/features` | Full feature list, grouped (Counter / Kitchen / Tables / Customers / Owner) |
| `/qr-menu` | Table QR ordering marketing page (animated `QrDemo`) |
| `/pricing` | Comparison + inclusions + transparency card |
| `/demo` | Dedicated lead-capture page (campaign landing) |
| `/blog` | "Counter Notes" index; posts live in `components/blog/posts/*` and are registered in `lib/blog.ts` |

To add a blog post: add its meta to `POSTS` in `lib/blog.ts`, create
`components/blog/posts/<slug>.tsx` using ONLY the primitives from
`components/blog/article-kit.tsx`, and register it in the `CONTENT` map in
`app/blog/[slug]/page.tsx`.

## Brand

The public product name is not decided yet. **"TezPOS" is a placeholder** —
change `brand` (plus contact details) in [`lib/site.ts`](lib/site.ts) and it
updates everywhere: nav, pricing, form slip, footer, metadata.

## Run

```sh
# minimal (public site only; admin shows a setup slip):
npm run dev                                       # http://localhost:3000

# full (admin panel live):
MONGODB_URI="mongodb://127.0.0.1:27017/tezpos" \
OWNER_EMAIL="owner@example.com" \
ADMIN_PASSWORD="your-strong-secret" \
SESSION_SECRET="$(openssl rand -base64 32)" \
VAULT_KEY="$(openssl rand -base64 32)" npm run dev

npx tsc --noEmit
npm run lint
npm test        # vault + session + RBAC unit tests (node:test)
```

(Do not `next build` on the low-RAM box — same rule as the main repo.)

## Animations & no-blank-on-load

Above-the-fold content (Nav, Hero) uses **CSS entrance animations**
(`.enter-rise` / `.enter-drop` / `.enter-fade` in `globals.css`), not
JS-driven opacity. This is deliberate: framer-motion's `initial={{opacity:0}}`
bakes `opacity:0` into the SSR HTML, so the page would be blank until JS
hydrates (a real flash on cold/slow loads). CSS animations run on first paint
with no JS wait, and degrade to visible under `prefers-reduced-motion` / no
JS. **Do not** reintroduce framer-motion `initial` opacity on above-the-fold
elements. Below-the-fold scroll reveals (`Reveal`, `whileInView`) stay
framer-motion — they're off-screen until scrolled, by which point JS is loaded.

## Languages

Default is **English**; the nav toggle switches to **Hindi (Hinglish)** — the
funny counter-voice copy. Implementation: `lib/i18n.ts` (`useLang()`, a
localStorage-backed global store, hydration-safe). Every component keeps a
`COPY = { en, hi }` object at the top; blog articles are Hinglish-only by
design (labeled on the blog index).

## Promo bar

The "first 100 cafes → 10% off" announcement bar + stickers come from `PROMO`
in `lib/site.ts` — set `enabled: false` to retire the offer everywhere.

## Admin panel — /admin (SaaS back office)

Multi-user, role-gated back office: dashboard (analytics + lead pipeline),
**Leads** (status pipeline + notes + product/date/search filters),
**Products** (register each product site + its ingest key), **Clients**
(customer records + an encrypted credential vault), **Users** (Owner-only
user management), **Account** (every user's own profile + password change).

### Roles + permissions

Four fixed roles, checked as `resource:action` permission strings on every
route (deny-by-default — the UI hides what the server would refuse, but the
server is always the authority):

| Can do | Owner | Admin | Editor | Viewer |
|---|:-:|:-:|:-:|:-:|
| Read leads / clients / products | ✅ | ✅ | ✅ | ✅ |
| Write leads / clients / products | ✅ | ✅ | ✅ | — |
| Delete clients | ✅ | ✅ | — | — |
| Reveal client credentials | ✅ | ✅ | — | — |
| View audit log | ✅ | ✅ | — | — |
| View users | ✅ | ✅ | — | — |
| Manage users (add/role/disable/reset/delete) | ✅ | — | — | — |

Admin has full read/write/delete on leads/clients/products plus credential
reveal and audit access, but cannot touch user management — that's
Owner-only. Editor is read+write (no delete/reveal) on leads/clients/products.
Viewer is read-only. Full matrix: `docs/specs/2026-08-20-admin-users-rbac-design.md` §5.2.

### First-run bootstrap

The very first Owner is **env-seeded**: on first run, if the `users`
collection is empty and `OWNER_EMAIL` + `ADMIN_PASSWORD` are set, one Owner
account is created with those credentials. Login is by **email** (not a bare
password) — `{ email, password }`.

The seeded Owner is **forced to set a new password on first login** and
cannot use any other admin function until that's done. After the change,
`ADMIN_PASSWORD` no longer logs anyone in (login is DB-based from then on);
it can be **removed from the environment** — keep `SESSION_SECRET`, which
becomes required for cookie verification once `ADMIN_PASSWORD` is gone. Env
creds only ever *seed*; they're inert once any user exists.

**Break-glass recovery:** if the Owner is locked out and no other Owner
exists, the operator (who controls Mongo) empties the `users` collection —
the next load re-seeds the Owner from env. This is the **only** recovery
path, by design (no email-based reset), and requires DB access.

### Environment (required)

```sh
MONGODB_URI="mongodb+srv://…"            # Atlas M0 or local mongod (REQUIRED in prod)
OWNER_EMAIL="owner@example.com"          # login id for the bootstrap Owner (required to seed)
ADMIN_PASSWORD="strong-random-min-8"     # bootstrap Owner's seed password; removable after first change
SESSION_SECRET="$(openssl rand -base64 32)"  # signs session cookies (recommended-required in prod)
VAULT_KEY="$(openssl rand -base64 32)"   # 32-byte key for the credential vault
# optional: VAULT_KEY_VERSION=1 (bump + keep VAULT_KEY_V<n> when rotating)
```

`SESSION_SECRET` is strongly recommended: with it, a leaked session cookie
reveals nothing about `ADMIN_PASSWORD`. Without it, the cookie key is
PBKDF2-stretched (200k iterations) from the password — still fine, just make
the password long and random. Once `ADMIN_PASSWORD` is removed post-bootstrap,
`SESSION_SECRET` is **required** (nothing else can verify cookies).

There is no email-based self-serve reset: an Owner resets another user's
password to a one-time temp password (shown once, forced to change on next
login); see **User management** below. Per-user `sessionEpoch` gives instant
revocation — disabling a user, changing their role, or resetting/changing
their password immediately invalidates that user's existing cookies, so
there's no separate "log everyone out" step to remember.

Put them in `.env.local` (gitignored) locally and in Vercel → Project →
Environment Variables for deploys. Without `MONGODB_URI` the public site
still works (leads fall back to `data/leads.ndjson`); the admin shows a
setup slip. Without `VAULT_KEY`, credential add/reveal is disabled.

### User management — /admin/users (Owner only)

Add users (email, name, role → a one-time temp password is shown once for
the Owner to hand over), change a user's role, enable/disable, reset a
password (temp shown once), delete (the last remaining active Owner is
protected — can't be demoted, disabled, or deleted). A user cannot change
their own role or disable their own account. Every user — any role — can
change their own password at `/admin/account`.

### Password storage

Admin user passwords are hashed with Node's built-in `crypto.scrypt` using
OWASP Password Storage parameters (`N=2**17, r=8, p=1`, 16-byte salt,
versioned format), never a third-party native dependency. If serverless
function memory ever gets tight, OWASP's sanctioned fallback ladder
(scrypt → bcrypt at work factor ≥10) is the documented escape hatch.

### Architecture (common base)

```
lib/db.ts            cached Mongoose connection (M0-safe pool, lazy URI)
lib/vault.ts         AES-256-GCM field vault — 12B IV, 16B tag, AAD-bound
                     to client+credential id, versioned keys (v1.iv.tag.ct)
lib/models/*         Product · Lead · Client · Visit · User (TTL 180d on visits)
lib/repos/*          ALL queries + DTO mapping (secretEnc/passHash never leave)
lib/rbac.ts          role → permission map + can(role, perm)
lib/password.ts      scrypt hash/verify (OWASP params)
lib/bootstrap.ts     env-seeded first-run Owner (idempotent)
lib/api-utils.ts     envelope, requireAuth()/requirePermission(), origin check, id validation
app/api/leads        public multi-product intake (x-product-key header)
app/api/track        public beacon (rate-limited)
app/api/admin/*      permission-gated CRUD (zod-validated)
app/admin/*          shell + dashboard + managers + users + account
```

### Anti-fake / anti-spam on the public lead endpoint

`/api/leads` is public (any product site posts to it), so it is layered:

1. **Per-IP rate limit** (10/min) — slows sustained abuse.
2. **Honeypot** — a hidden `company` field; if a bot fills it, the API
   returns success but stores nothing (no signal to the bot).
3. **Strict validation** (`lib/leads.ts`, shared client+server): sane email
   syntax; fake-mobile heuristics (all-same-digit, sequential); placeholder
   domains (RFC 2606 `example.*`, `test.com`, …) and a disposable-domain
   blocklist (mailinator, 10minutemail, yopmail, …) are rejected with a
   specific message.
4. **MX/A deliverability** (`lib/lead-guard.ts`, server): the email domain
   must resolve mail/A records. **Fail-open** — a transient DNS blip never
   rejects a real lead; only a domain that definitively does not exist
   (`ENOTFOUND`/`ENODATA`) is blocked.
5. **Duplicate suppression** — the same mobile can't re-submit to the same
   product within 24h (returns success, stores once).
6. **Turnstile (opt-in, the strongest layer vs. a direct API caller)** —
   inert until you set both env vars together:
   ```sh
   NEXT_PUBLIC_TURNSTILE_SITE_KEY="0x..."   # public — renders the widget
   TURNSTILE_SECRET="0x..."                  # server — verifies the token
   ```
   Get a free widget at Cloudflare → Turnstile. **Set both or neither** —
   with only the secret set, the server would reject every lead (no token);
   with only the public key, the widget shows but isn't enforced. The
   disposable-domain list is a curated subset — refresh it from
   github.com/disposable-email-domains if spam patterns shift. A determined
   attacker scripting valid-looking unique data past all no-CAPTCHA layers is
   only fully stopped by enabling Turnstile.

### Multi-product lead intake

Register a product in /admin/products → copy its **ingest key** → that
product's website POSTs the same JSON as the demo form to
`https://<this-site>/api/leads` with header `x-product-key: <ingest key>`.
Leads land tagged with that product; rotate the key any time.

### Security model

- Auth: HMAC-signed httpOnly `sameSite=strict` cookie now carries identity —
  `<userId>.<epoch>.<expiry>.<hmac>` (`lib/admin-auth.ts`). `proxy.ts` does a
  fast edge-safe signature+expiry check; the Node layer (`requireAuth` /
  `requirePermission`, `lib/api-utils.ts`) is authoritative — it re-loads the
  user, checks `status === "active"` and the session epoch, then the specific
  `resource:action` permission (never the role name) per §5 of the RBAC
  design. Login is rate-limited per-IP (5/15min) **and** per-account
  (exponential backoff on `failedAttempts`, capped, never permanent) — both
  return a generic error, so failed logins don't leak whether an email exists.
- Per-user `sessionEpoch` gives **instant revocation**: disabling a user,
  changing their role, or resetting/changing their password bumps the epoch,
  which invalidates that user's existing cookies on their very next request —
  no separate "log everyone out" step.
- Credentials: encrypted at rest (AES-256-GCM); plaintext exists only in the
  authed, rate-limited, no-store `/reveal` response. AAD binding means a
  ciphertext moved to another record refuses to decrypt. Key rotation:
  bump `VAULT_KEY_VERSION`, set new `VAULT_KEY`, keep old key as
  `VAULT_KEY_V<n>` until secrets are re-saved.
- Admin mutations require a same-origin `Origin` header (CSRF depth).
- Security headers in `next.config.ts` (nosniff, frame-ancestors 'none',
  referrer/permissions policy); HSTS comes from Vercel.
- `/admin` is `noindex` + robots-disallowed. Tracking stays anonymous.
- Session cookie is HMAC-signed with `SESSION_SECRET` (or a PBKDF2-stretched
  password key); constant-time verified; expiry checked.
- Credential vault records carry a key check value — swapping `VAULT_KEY`
  without bumping `VAULT_KEY_VERSION` fails loudly instead of corrupting.
- Every credential reveal + login/user-management event is written to an
  audit log with the acting user attributed (`Audit` model, `actor` field,
  1-year TTL); the dashboard shows recent reveals so a leak can be scoped.
- Vault + session + RBAC invariants are pinned by `npm test` (node:test) —
  run it in CI so a refactor can't silently weaken the crypto or the
  permission matrix.
- Accepted risks (small team, low-value target): stateless sessions —
  logout clears the cookie, a stolen token lives until expiry or the next
  epoch bump; in-memory per-IP rate limits are per-instance (per-account
  backoff lives in the DB and is shared); the credential Copy button uses the
  OS clipboard (cleared by the OS, not the app); `/api/leads` is
  intentionally open cross-origin (the ingest key only tags writes, never
  gates reads) and is rate-limited.

### Deploy checklist

1. Atlas M0 → create DB user + allow Vercel egress (0.0.0.0/0 with strong
   password is the M0-typical setup) → `MONGODB_URI`.
2. Vercel env vars: `MONGODB_URI`, `OWNER_EMAIL`, `ADMIN_PASSWORD`,
   `SESSION_SECRET`, `VAULT_KEY`.
3. Deploy, open `/admin` → first login with `OWNER_EMAIL` + `ADMIN_PASSWORD`
   → forced password change → dashboard seeds the default product. Add other
   users from `/admin/users`; `ADMIN_PASSWORD` can then be removed (keep
   `SESSION_SECRET`).
4. Old `data/*.ndjson` files are dev-era; delete before going live.

## Leads

The demo form (name, mobile, email, city, pincode) POSTs to
`app/api/leads/route.ts`, which validates (shared rules in `lib/leads.ts`)
and appends to `data/leads.ndjson` — one JSON object per line. That file is
gitignored (PII).

**Before running paid traffic on Vercel:** serverless filesystems are
ephemeral — swap the `appendFile` in the route for a real sink (MongoDB,
Google Sheet webhook, or email). The validation and envelope can stay.

## Design system

- Concept: "cafe at night" — warm espresso dark ground, amber counter light,
  thermal-receipt paper as the signature material (hero receipt prints on
  loop; the lead form is an order slip).
- Tokens: `app/globals.css` (`--ink`, `--paper`, `--amber`, …).
- Type: Bricolage Grotesque (display) / Instrument Sans (body) /
  Spline Sans Mono (receipt + labels), via `next/font/google`.
- Motion: `motion` (framer-motion successor); every animation respects
  `prefers-reduced-motion`.
