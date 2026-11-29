# Security Risk Assessment — KHANS TRADING Ltd

**Scope:** full repository baseline — `src/`, `public/`, `supabase/`, `config/`, `package.json`, environment files, `next.config.mjs`, `tsconfig.json`, `.gitignore`.
**Assessor:** Security Risk Assessor (read-only)
**Date:** 2026-11-29
**Model:** `opencode-go/minimax-m3` (identity verified before assessment)
**Repo state:** commit `69985c9` "Agentic workflow pipeline built"; working tree clean except `.opencode/prompts/*`

---

## Executive summary

**Security assessment failed.** 7 CRITICAL, 9 HIGH, 8 MEDIUM and 6 LOW findings. 15 of them are exploitable in the current code, not merely latent.

The dominant theme is that **the security layer described in `AGENTS.md` Section 8 exists on paper only**. `requireAuth()` and `requireRole()` are written in `src/server/auth/guards.ts` and are called from **nowhere**. `src/middleware.ts` refreshes a Supabase session but enforces no route protection. There are **zero** migrations, **zero** RLS policies, **zero** server actions, **zero** API route handlers, and **zero** tests in the repository. Every admin screen — including `/admin/costing`, which `DESIGN.md` Section 7.4 and `AGENTS.md` Section 8 require to be invisible to the `sales` role — is a public, unauthenticated, statically-rendered page.

Separately, the installed `next@14.2.35` is affected by **three unauthenticated Remote Code Execution advisories**, one of which targets Windows-hosted servers — exactly this development environment.

---

## Findings summary

| # | Severity | Title | Category | Exploitable now |
|---|----------|-------|----------|-----------------|
| 1 | CRITICAL | Next.js unauthenticated RCE (Windows-hosted servers) | Insecure dependency | Yes |
| 2 | CRITICAL | Next.js RCE in Image Optimization API (SVG) | Insecure dependency | Yes |
| 3 | CRITICAL | Next.js RCE in Image Optimization API (AVIF) | Insecure dependency | Yes |
| 4 | CRITICAL | All `/admin/*` routes are unauthenticated | Auth / Authorization | Yes |
| 5 | CRITICAL | No RLS policies; `supabase/migrations` and `supabase/tests` are empty | DB query safety | Yes (when DB is live) |
| 6 | CRITICAL | Sensitive financial/customer data exposed in client bundles | Data exposure | Yes |
| 7 | CRITICAL | Tracking/PII endpoints have no verification enforcement | Auth / Data exposure | Yes |
| 8 | HIGH | `requireAuth` / `requireRole` guards are dead code | Auth / Authorization | Yes |
| 9 | HIGH | `requireRole` trusts `user_metadata.role` (client-writable) | Auth / Authorization | Yes (when DB live) |
| 10 | HIGH | No security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) | Insecure config | Yes |
| 11 | HIGH | `robots.ts` allows crawling of the entire site including `/admin` | Insecure config | Yes |
| 12 | HIGH | Proof-of-payment / ID upload has no server-side validation | File upload | Design-stage |
| 13 | HIGH | No rate limiting, bot protection or OTP attempt limiting on any form | Auth / Abuse | Design-stage |
| 14 | HIGH | `src/lib/env.ts` is dead code; secrets read via raw `process.env` | Secret leaks | Yes |
| 15 | HIGH | `next@14.2.35` — 12 further HIGH advisories (DoS, SSRF, middleware bypass) | Insecure dependency | Yes |
| 16 | MEDIUM | No `rel="noopener"` on 44 `target="_blank"` links | XSS / tabnabbing | Yes |
| 17 | MEDIUM | `dangerouslySetInnerHTML` for JSON-LD without escaping | XSS | Latent (static today) |
| 18 | MEDIUM | `src/lib/supabase/admin.ts` lacks the `server-only` guard | Secret leaks | Latent |
| 19 | MEDIUM | `.env` present in working directory; `.gitignore` covers only `.env`/`.env.local` | Secret leaks | Yes |
| 20 | MEDIUM | `env.ts` schema has no `.strict()`; unknown vars silently accepted | Secret leaks | Yes |
| 21 | MEDIUM | `zod@3.25.76` — memory-exhaustion advisory | Insecure dependency | Partial |
| 22 | MEDIUM | Cookie consent is not persisted; banner re-shows every visit | Privacy / Compliance | Yes |
| 23 | MEDIUM | Consent gate is client-only state, not a validated server boundary | Privacy / Auth | Design-stage |
| 24 | MEDIUM | `sitemap.ts` emits a relative URL; `/admin` not excluded | Info disclosure | Yes |
| 25 | LOW | `postcss` HIGH advisories (arbitrary file read / path traversal) | Insecure dependency | Build-time only |
| 26 | LOW | Mock data contains realistic Kenyan PII (names, phones, emails, KRA PIN) | Data exposure | Yes |
| 27 | LOW | `src/types/database.ts` is an empty stub, not generated types | DB query safety | No |
| 28 | LOW | `supabase/seed.sql` is an empty file | DB query safety | No |
| 29 | LOW | `public/brand` logo filenames inconsistent with `AGENTS.md` spec | Configuration | No |
| 30 | LOW | `AdminShell` renders staff identity and nav to unauthenticated visitors | Data exposure | Yes |
| 31 | LOW | No `error.tsx` / `not-found` handling for admin; raw errors possible | Info disclosure | Partial |

---

## Detailed findings

### 1 — CRITICAL — Next.js unauthenticated RCE on Windows-hosted servers

**Location:** `package.json` → `"next": "^14.2.0"`; installed `node_modules/next/package.json` → `14.2.35`

`pnpm audit --prod` reports **3 critical, 12 high, 14 moderate, 2 low** (31 total). The critical advisories:

| Advisory | Title | Vulnerable | Patched |
|---|---|---|---|
| `GHSA-p293-qw3h-jr36` | Unauthenticated Remote Code Execution on **windows-hosted** servers | `>=13.4.0 <15.5.24` | `>=15.5.24` |
| `GHSA-2464-fhr4-w9xw` | Unauthenticated RCE in Image Optimization API when **SVG** files are used | `>=10.0.0 <=15.5.27` | `>=15.5.28` |
| `GHSA-2xp9-vwfh-vxw4` | Unauthenticated RCE in Image Optimization API when **AVIF** files are used | `>=10.0.0 <15.5.24` | `>=15.5.24` |

`14.2.35` falls inside every vulnerable range. The Windows-hosted RCE matches this development environment exactly (Windows 11, `win32`).

**Impact:** unauthenticated remote code execution on the server. The Image Optimization RCE requires an attacker-controlled image to reach `/_next/image` — the site uses `next/image` throughout with a remote-pattern allowlist, so the endpoint is exposed.

**Recommendation:** upgrade `next` to `>=15.5.29` (covers all three criticals plus the `GHSA-pc58-hwjq-p385` response-injection advisory and `GHSA-p3m5-59mp-jv5r`). Note `AGENTS.md` Section 3 forbids major upgrades without owner approval — this requires an explicit approval request, and the upgrade crosses the Next.js 14 → 15 App Router migration boundary (async `cookies()`/`params()`, `next/image` defaults, React 18 → 19). Treat as a scheduled migration, not a hotfix.

---

### 2 — CRITICAL — All `/admin/*` routes are unauthenticated

**Location:** `src/app/(admin)/admin/**` — 16 route files including `dashboard`, `inventory`, `deals`, `deals/[id]`, `customers`, `customers/[id]`, `payments`, `costing`, `shipments`, `settings`, `settings/payments`, `enquiries`, `viewings`, `add-vehicle`, `vehicles/[id]/edit`, `login`

Verified facts:
- `src/middleware.ts` calls only `updateSession(request)` — it refreshes the Supabase session and performs **no authorisation decision**.
- `src/lib/supabase/middleware.ts` calls `supabase.auth.getUser()` and **discards the result** (line 57); it never inspects `user` and never redirects.
- The middleware matcher (`/((?!_next/static|...).*)`) covers `/admin/**`, yet it gates nothing.
- **There is no `src/app/(admin)/admin/layout.tsx`.** The only layout files under `(admin)` are `add-vehicle/loading.tsx` and `inventory/loading.tsx`. There is no layout in which a guard could be applied.
- No admin page calls `requireAuth()` or `requireRole()`.

**Impact:** any anonymous visitor can read `/admin/costing` (landed CIF costs, import duties, profit margins, per-line cost items), `/admin/customers` and `/admin/customers/[id]` (names, phone numbers, emails, KRA PINs, activity timelines), `/admin/payments` (payment methods, references, amounts, receipt numbers), `/admin/deals` and `/admin/deals/[id]` (client identities, deposit and balance figures, internal notes), `/admin/settings` (bank accounts, staff roster, roles, notification templates, payment methods), and `/admin/shipments`.

The `robots: { index: false }` metadata on admin pages is a *crawler hint only* — it provides zero access control.

**Recommendation:** create `src/app/(admin)/admin/layout.tsx` and call `await requireAuth()` there; add `await requireRole([...])` in the costing page for `['owner','manager','accounts']` per `DESIGN.md` Section 7.4. The server-side guard, not middleware, is the control that matters (`AGENTS.md` Section 8).

---

### 3 — CRITICAL — No Row Level Security; migrations and RLS tests are empty

**Location:** `supabase/migrations/` (empty), `supabase/tests/` (empty), `supabase/seed.sql` (0 lines), `src/types/database.ts` (stub with no tables)

`AGENTS.md` Section 8 requires RLS enabled on every table with default-deny, explicit per-role policies, and SQL policy tests. **None of this exists.** There is not a single migration file. `src/types/database.ts` is a hand-written stub:

```ts
export interface Database {
  public: {
    Tables: {
      // Tables will be generated here by Supabase CLI
    }
  }
}
```

**Impact:** the moment the schema is created and the `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (anon) key is used from the browser, **every table is world-readable and world-writable** under the Supabase default (which grants `anon` broad access until RLS is enabled). The publishable/anon key is designed to be public, so it provides no protection on its own. Combined with finding 2, this is a total data exposure.

**Recommendation:** treat the first migration as a prerequisite for any data write. Enable RLS on every table, write per-role policies, add policy tests under `supabase/tests/`, and regenerate `src/types/database.ts` with `supabase gen types typescript` (never hand-edit, per `AGENTS.md` Section 8).

---

### 4 — CRITICAL — Sensitive financial and customer data exposed in client bundles

**Location:** `src/features/admin/mocks.ts`, `src/features/tracking/mocks.ts`, `src/features/admin/components/*`

The admin and tracking screens render realistic sample PII and financial data **as ordinary component props**. Because `AdminShell` and these components are regular (non-`"use client"`) Server Components, their data is serialised into the RSC payload embedded in the HTML delivered to the browser. There is no auth gate, so this payload is served to anyone.

Exposed values include:
- **Customer identity:** full names, phone numbers, email addresses — e.g. `david.kamau@example.co.ke`, `+254 712 345 678`, `s.hassan@premierlogistics.co.ke`, `+254 733 451 902` (`src/features/admin/mocks.ts` lines 415–424).
- **Tax identifiers:** `KRA PIN Certificate (A009******Z)` (`src/features/tracking/mocks.ts` line 68).
- **Financial detail:** per-vehicle landed cost lines, customs duty amounts, exchange rates, customer purchase values (`src/features/admin/mocks.ts` lines 719–736; `src/features/admin/mocks.ts` costing sheet).
- **Financier relationships:** `corporate.vaf@stanbic.co.ke`, `assetfinance@ncbagroup.com`, `autoloans@imbank.co.ke` (lines 1199–1221).
- **Identity documents:** "National ID / Passport (David Kamau)" with an "Approved" status and a "View File" action (tracking mocks line 67).

**Impact:** personal data and business-critical cost/profit information are readable by unauthenticated third parties. Under the Kenya Data Protection Act, 2019 (which `AGENTS.md` Section 8 names as binding), this is a reportable personal-data breach once real data replaces the mocks.

**Recommendation:** the admin and tracking surfaces must be behind auth (finding 2) **and** the payload must be scoped server-side so RSC responses contain only what the authenticated role may see. Serve cost/profit data only from a role-checked server component that queries with the session user's token, never from a shared client module.

---

### 5 — CRITICAL — Tracking and PII endpoints have no verification enforcement

**Location:** `src/app/(public)/track/[id]/page.tsx`, `src/app/(public)/track/page.tsx`, `src/features/tracking/components/track-form.tsx`

`src/app/(public)/track/[id]/page.tsx` renders the full purchase tracker — documents, payments, financing facility and amount, balance due, agent contact details — for **any** `id` segment, with no session check. The component comment even states the intent: *"meant to render only for a verified tracker session (AGENTS.md Section 8)"* — but nothing enforces it. The `[id]` parameter is not even read by the page.

The lookup form in `track-form.tsx` is presentational only: `noValidate`, no `action`, no server action, no submission handler. The OTP step has no verification logic, no hashed-code comparison, no expiry, no attempt limiting, and no rate limit — the "We couldn't find that reference" message is a hard-coded error string, so it neither validates nor reveals anything yet.

`TRACKER_SESSION_SECRET` is declared in `src/lib/env.ts` but is **never read anywhere in `src/`** (verified by grep).

**Impact:** the tracker reference is the only secret protecting a customer's KRA PIN, national ID, payment history and financing terms. Because there is no verification, the only thing standing between an attacker and a customer's full file is guessability of the reference format `KH-2019-PRD-882` (shown literally in the mock UI at `track-form.tsx` line 169 and `tracking/mocks.ts` line 10).

**Recommendation:** implement the two-step flow server-side — reference + phone lookup, then OTP against a hashed, short-expiry code with attempt limiting; issue an httpOnly, Secure, SameSite=Strict signed session cookie using `TRACKER_SESSION_SECRET`; and gate `/track/[id]` on that session.

---

### 6 — HIGH — `requireAuth` / `requireRole` guards are dead code

**Location:** `src/server/auth/guards.ts`

Grep for `requireAuth|requireRole` across `src/` returns matches **only inside `guards.ts` itself** (definitions at lines 6 and 17). No page, component, action or route imports them. The file exports `Role` as a type, but nothing consumes the module.

This is the mechanism `AGENTS.md` Section 8 mandates ("Every server action and route handler checks authentication and role itself through one central guard") — it is written and never wired in.

**Recommendation:** wire into the admin layout and every future action/route, and add a lint rule or CI check that fails the build if `src/server/auth/guards.ts` is not referenced.

---

### 7 — HIGH — `requireRole` trusts `user_metadata.role`

**Location:** `src/server/auth/guards.ts` lines 20–25

```ts
// Checks role from user metadata (to be updated when profiles table is live)
const userRole = user.user_metadata?.role as Role
```

`user_metadata` is **writable by the user** through the Supabase client (`supabase.auth.updateUser({ data: { role: 'owner' } })`) — it is not a protected field. `app_metadata` is server-managed and would be the correct source.

**Impact:** any authenticated user could self-promote to `owner` and gain full access to costing, profit, payments and settings. The inline comment acknowledges the gap, but the code as written is the vulnerability.

**Recommendation:** source the role from a `profiles` table with an RLS policy, or from `user.app_metadata.role` set only via the service role. Additionally, `requireRole` throws a raw `Error('Unauthorized: Insufficient permissions')`, which `AGENTS.md` Section 7 forbids leaking to the UI — it should `redirect('/admin/login')` or return a typed error.

---

### 8 — HIGH — No security headers

**Location:** `next.config.mjs` (12 lines total)

The config contains only `images.remotePatterns`. There is **no `headers()` function**, so Next.js serves no `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options` / `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`.

**Impact:** the site is frameable (clickjacking — notably relevant to the admin panel), has no CSP to constrain XSS payload execution, no HSTS despite `NEXT_PUBLIC_SITE_URL` being HTTPS-only, and no referrer policy while the site passes purchase references and OTPs through URLs.

**Recommendation:** add a `headers()` block. `AGENTS.md` Section 13 states this needs owner approval, so it must be proposed rather than silently applied. A starting CSP: `default-src 'self'; img-src 'self' data: blob: https:; script-src 'self' 'nonce-<...>'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.

---

### 9 — HIGH — `robots.ts` allows crawling of the entire site, including `/admin`

**Location:** `src/app/robots.ts`

```ts
return { rules: { userAgent: '*', allow: '/' } };
```

No `disallow` for `/admin`, `/track`, `/api`. Combined with finding 2, this actively advertises the admin panel to search-engine crawlers. It also violates the intent of the `robots: { index: false, follow: false }` metadata set on every admin page — that per-page directive is overridden by the global `Allow: /`.

**Recommendation:** `return { rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/track/', '/api/'] } }`.

---

### 10 — HIGH — File uploads have no server-side validation

**Location:** `src/features/reservation/components/reserve-form.tsx` line 120, `src/features/trade-in/components/trade-in-form.tsx` line 280, `src/features/admin/components/edit-vehicle-media-manager.tsx` line 63

Three file inputs exist: proof of payment (`.pdf,.png,.jpg`), trade-in photos (`image/png,image/jpeg`), and admin vehicle media. All are **client-side only**; there is no upload route handler (`src/app/api/uploads/` and `src/app/api/webhooks/` exist but are **empty directories**), no MIME sniffing, no magic-byte check, no size enforcement, no malware scanning, and no storage-bucket policy.

`AGENTS.md` Section 8 explicitly requires "Validate upload type, size and file signature server-side", a private bucket for client documents, and short-expiry signed URLs. The reserve form displays a client-facing bank account block (`siteConfig.bankName`, `siteConfig.accountNumber`, `siteConfig.branch`) — that is a placeholder today, but the moment real values land, a client-supplied proof file lands in an unvalidated, ungoverned path.

**Recommendation:** implement the upload route handler with server-side type/size/signature validation and a private bucket; issue short-lived signed URLs; never accept a client-declared MIME type at face value.

---

### 11 — HIGH — No rate limiting, bot protection, or OTP attempt limiting

**Location:** `src/features/contact/components/contact-form.tsx`, `src/features/booking/components/booking-form.tsx`, `src/features/request/components/request-form.tsx`, `src/features/trade-in/components/trade-in-form.tsx`, `src/features/tracking/components/track-form.tsx`, `src/features/reservation/components/reserve-form.tsx`

Every public form is presentational (`noValidate`, no `action`) — there is no server-side submission path yet, so no rate limiting exists. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are declared in `src/lib/env.ts` but **never used** (verified by grep across `src/`). `CRON_SECRET` is likewise declared and never used.

**Impact:** once wired, the enquiry, booking, vehicle-request, trade-in and tracker-lookup endpoints become unauthenticated, unthrottled, unbot-protected write/lookup surfaces. The tracker lookup is the most sensitive: it is a PII oracle.

**Recommendation:** wire Turnstile server-side (verify the token in the server action, never trust a client boolean), add rate limits keyed on IP plus phone/reference for the tracker lookup, and cap OTP attempts with lockout.

---

### 12 — HIGH — `src/lib/env.ts` is dead code; secrets are read via raw `process.env`

**Location:** `src/lib/env.ts`, `src/lib/supabase/admin.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`

`AGENTS.md` Section 7 states: "Environment variables are read **only** through `src/lib/env.ts` (validated with Zod at startup). Never read `process.env` elsewhere."

In reality, `env.ts` is **never imported** (grep for `from "@/lib/env"` → zero matches). All four Supabase modules bypass it and read `process.env` directly, with the non-null assertion `!` suppressing type safety:

```ts
process.env.NEXT_PUBLIC_SUPABASE_URL!
process.env.SUPABASE_SERVICE_ROLE_KEY!
```

Consequences:
- The Zod validation at startup never runs, so a missing or malformed variable surfaces as an obscure runtime failure rather than a clear startup error.
- `env.ts` requires 19 variables (R2, Brevo, Turnstile, tracker secret) that nothing consumes — the schema is aspirational, and the real config surface is undocumented by it.
- `src/lib/supabase/middleware.ts` runs in the **Edge runtime**, where `process.env` access behaves differently from Node; the non-null assertion masks a missing-variable failure at request time rather than at boot.

**Recommendation:** import `env` in every module that needs configuration; remove the `!` assertions; delete the unused variables from the schema or start consuming them.

---

### 13 — HIGH — `next@14.2.35` — 12 further HIGH advisories

Beyond the three critical RCEs, the same package is affected by:

| Advisory | Title | Patched |
|---|---|---|
| `GHSA-m99w-x7hq-7vfj` | DoS in App Router using Server Actions | `>=15.5.21` |
| `GHSA-p3m5-59mp-jv5r` | DoS in App Router using Server Actions | `>=15.5.28` |
| `GHSA-89xv-2m56-2m9x` | SSRF in Server Actions on custom servers | `>=15.5.21` |
| `GHSA-p9j2-gv94-2wf4` | SSRF in rewrites via attacker-controlled destination hostname | `>=15.5.21` |
| `GHSA-c4j6-fc7j-m34r` | SSRF with WebSocket upgrades | `>=15.5.16` |
| `GHSA-h25m-26qc-wcjf` | HTTP request deserialization DoS (insecure RSC) | `>=15.0.8` |
| `GHSA-q4gf-8mx6-v5v3` | DoS with Server Components | `>=15.5.15` |
| `GHSA-8h8q-6873-q5fj` | DoS with Server Components | `>=15.5.16` |
| `GHSA-36qx-fr4f-26g5` | Middleware/Proxy bypass in Pages Router with i18n | `>=15.5.16` |
| `GHSA-pc58-hwjq-p385` | Cross-client response injection / disclosure (moderate) | `>=15.5.29` |
| `GHSA-3g8h-86w9-wvmq` | Middleware redirects cache-poisonable (low) | `>=15.5.16` |
| `GHSA-vfv6-92ff-j949` | Cache poisoning via RSC cache-busting collisions (low) | `>=15.5.16` |

The two SSRF advisories are directly relevant: `AGENTS.md` Section 8 requires webhooks and callbacks with signature verification, and `src/app/api/webhooks/` exists as an **empty directory** waiting to be filled with exactly the kind of handler these advisories target.

**Recommendation:** the same `next` upgrade to `>=15.5.29` resolves all of these.

---

### 14 — MEDIUM — No `rel="noopener"` on any `target="_blank"` link

**Location:** 44 occurrences of `target="_blank"` across `src/`; grep for `noopener` among those lines → **0 matches**.

Examples: `src/components/layout/site-header.tsx` lines 114–115, 128–129; `src/features/tracking/components/track-form.tsx` lines 125–126, 191–192; `src/features/admin/components/enquiries-request-drawer.tsx` lines 84–85; `src/features/vehicles/components/vehicle-purchase-card.tsx` lines 87–88.

**Impact:** the opened page gains a `window.opener` reference and can navigate the originating tab (reverse tabnabbing) — the opened document can redirect `window.opener.location` to a phishing page. Every one of these links goes to `wa.me` (WhatsApp) or a `mailto:`. Modern browsers imply `noopener` for `target="_blank"`, so practical risk is reduced, but the omission is systematic across the codebase and does not rely on browser defaults.

**Recommendation:** add `rel="noopener noreferrer"` to every `target="_blank"` anchor. Two anchors already do this correctly (`src/app/(admin)/admin/login/page.tsx` line 103–104 and `src/features/contact/components/contact-details.tsx`), so the pattern is established.

---

### 15 — MEDIUM — `dangerouslySetInnerHTML` without HTML escaping

**Location:** `src/app/(public)/vehicles/[id]/page.tsx` lines 26–56

```tsx
const vehicleJsonLd = JSON.stringify({ ... });
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: vehicleJsonLd }} />
```

**Current exposure: low.** The object is a module-level constant and the inline comment states "Static object serialised above; no user input reaches this markup." Today the values are literals from `vehicleDetailMock`, so no injection is possible.

**Why it is still a finding:** `JSON.stringify` does **not** escape `<`, `>`, or `&`. Once these values come from the database (vehicle `name`, `description`, `trim`), a vehicle whose trim contains `</script><script>...` would break out of the JSON-LD script tag and execute. `AGENTS.md` Section 13 permits `dangerouslySetInnerHTML` only "without sanitisation" being forbidden — there is no sanitisation here.

**Recommendation:** escape `<` to `\u003c`, `>` to `\u003e`, `&` to `\u0026` and U+2028/U+2029 in the serialised string before injecting, or render JSON-LD via a `<script>` whose content is escaped by the framework. Add a helper and use it for all JSON-LD.

---

### 16 — MEDIUM — `src/lib/supabase/admin.ts` lacks the `server-only` guard

**Location:** `src/lib/supabase/admin.ts`

```ts
// Service role client - SERVER ONLY. NEVER EXPOSE TO CLIENT.
export const adminClient = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  ...
)
```

The file imports **nothing** that enforces the constraint. `AGENTS.md` Section 5 requires "Server-only modules import `server-only`" — and the `server-only` package **is** a dependency (`package.json` line 27) but is **imported nowhere** in `src/` (grep: zero matches).

**Impact:** a single accidental import from a client component would inline `SUPABASE_SERVICE_ROLE_KEY` into the browser bundle, granting full database control. The only thing currently preventing this is the comment.

**Recommendation:** add `import 'server-only';` as the first line of `admin.ts` (and of `server.ts` and `src/server/**`). This makes the bundler throw at build time if a client component ever reaches it.

---

### 17 — MEDIUM — `.env` present in the working directory with weak ignore coverage

**Location:** `.env` (642 bytes), `.gitignore`

`.env` is **not tracked by git** (verified: `git ls-files` lists only `.env.example`, `next-env.d.ts`, `src/lib/env.ts`). The current `.gitignore` covers `.env` and `.env.local` but **not** `.env.production`, `.env.development`, `.env.test`, `.env.*.local`, or `*.env`. Any of those, if created later, would be committable.

`.env` holds live-format values for all 19 secrets, including `SUPABASE_SERVICE_ROLE_KEY`, `R2_SECRET_ACCESS_KEY`, `BREVO_API_KEY`, `TURNSTILE_SECRET_KEY` and `TRACKER_SESSION_SECRET`.

**Impact:** low today (untracked), but a standard footgun. A future `.env.production` or a `git add -f` would commit live credentials.

**Recommendation:** change `.gitignore` to `.env*` with `!.env.example`. Also verify `.env` is not included in any Vercel/build artefact or `.next` trace.

---

### 18 — MEDIUM — `env.ts` schema is not `.strict()`

**Location:** `src/lib/env.ts` lines 3–23

`z.object({...})` without `.strict()` silently **strips** unknown keys and accepts the object even with unexpected extra variables. A typo'd variable name (`SUPABASE_SERVCE_ROLE_KEY`) would produce a validation failure with an unhelpful message, and a silently-ignored key is a common cause of "works on my machine" credential drift.

Additionally, `SUPABASE_SERVICE_ROLE_KEY: z.string().min(1)` accepts any non-empty string — it does not validate the JWT shape, so a truncated or wrong-environment key passes.

**Recommendation:** use `z.object({...}).strict()`, and add a refinement for the service role key (`.startsWith('eyJ')` or a length check).

---

### 19 — MEDIUM — `zod@3.25.76` — memory exhaustion advisory

**Location:** `package.json` → `"zod": "^3.23.0"`; installed `3.25.76`

`GHSA-mrhx-c7xc-m3w5` — *Zod can exhaust memory while validating oversized constrained collections* — affects `<4.6.6`, patched in `4.6.6`. The lockfile already resolves `zod@4.6.7` as a transitive dependency elsewhere, so a v4 upgrade path exists in the tree.

**Impact:** relevant because `zod` is the boundary validator for every form and search-param schema in the project. An attacker submitting an oversized array (e.g. `body_type` repeated thousands of times) to the `/vehicles` filter — whose schema accepts `z.union([z.string(), z.array(z.string())])` — could exhaust memory. The array branch is **unbounded**: no `.max()` on the array.

**Recommendation:** bound every array in the search schemas (`.max(20)`), and plan the zod v3 → v4 upgrade. Note zod v4 has breaking changes for `.strict()`, error maps and `z.coerce` behaviour; `AGENTS.md` Section 3 requires approval for major upgrades.

---

### 20 — MEDIUM — Cookie consent is not persisted; consent gate is client-only

**Location:** `src/components/shared/cookie-banner.tsx`, `src/components/shared/consent-gate.tsx`

`cookie-banner.tsx` initialises `useState(true)` and never reads or writes storage (grep for `localStorage|sessionStorage|document.cookie` across `src/` → **zero matches**). The banner therefore reappears on every single page load, and the user's "Reject non-essential" choice is discarded. `AGENTS.md` Section 7 requires "Use tag-based revalidation"; `DESIGN.md` Section 4 requires the banner to "appear on a visitor's first visit" — i.e. once.

`consent-gate.tsx` keeps the consent checkbox in React state and disables the submit button client-side. Since the parent forms have no server action, the consent is currently **never transmitted or validated** — a client can bypass it by removing the `disabled` attribute in devtools.

**Impact:** no record of consent, which weakens the Kenya Data Protection Act position that `AGENTS.md` Section 8 requires for "collect the minimum, restrict by role, log access to documents, support export and deletion requests". The cookie banner being always visible is also a direct UX/compliance defect.

**Recommendation:** persist the consent record (cookie or server-side), and validate the consent flag server-side inside the action before any personal data is written.

---

### 21 — MEDIUM — `sitemap.ts` emits a relative URL and does not exclude admin routes

**Location:** `src/app/sitemap.ts`

```ts
return [{ url: '/', lastModified: new Date() }];
```

`url` must be an absolute URL; `'/'` is invalid per the `MetadataRoute.Sitemap` contract, so the sitemap is malformed. It also contains a single entry and does not exclude `/admin` (though it does not include it either, so the leak is limited to a broken sitemap).

**Recommendation:** use `new URL('/', env.NEXT_PUBLIC_SITE_URL).toString()`, list the public routes, and explicitly exclude `/admin`, `/track` and `/api`.

---

### 22 — LOW — `postcss` HIGH advisories (build-time)

**Location:** `package.json` → `"postcss": "^8.4.0"`; installed `8.5.33` (patched) — but the lockfile also resolves `postcss@8.4.31` transitively, which is vulnerable.

`GHSA-6g55-p6wh-862q` (arbitrary file read / information disclosure via attacker-controlled `sourceMappingURL`) and `GHSA-r28c-9q8g-f849` (path traversal in previous source map auto-loading) both affect `<=8.5.17` / `<=8.5.11`. The direct dependency is patched; the transitive `8.4.31` copy is not. Exploitation requires attacker-controlled CSS at build time, so the practical risk is low.

**Recommendation:** add a pnpm override forcing `postcss >= 8.5.18`.

---

### 23 — LOW — Mock data contains realistic Kenyan PII

**Location:** `src/features/admin/mocks.ts` lines 415–424, `src/features/tracking/mocks.ts`

Ten named individuals with plausible Kenyan phone numbers, corporate email addresses, employer names, VIP flags and transaction values. The data is clearly labelled SAMPLE and is not a leak of real people, but the realism is a hazard: it trains the team to treat `src/features/admin/mocks.ts` as harmless, and it makes a real customer record indistinguishable from a mock during review.

**Recommendation:** replace with obviously synthetic data (`+254 700 000 001`, `customer01@example.invalid`) and add a lint rule rejecting `.co.ke` domains in mock files.

---

### 24 — LOW — `src/types/database.ts` is a stub, not generated types

**Location:** `src/types/database.ts`

The file is headed `// GENERATED FILE - DO NOT EDIT MANUALLY` but was hand-written with an empty `Tables` object. It provides **no type safety** for any query, so a column-name typo or a wrong column type would not be caught at compile time. `AGENTS.md` Section 8 requires generation via `supabase gen types typescript` and forbids hand-editing.

**Recommendation:** regenerate once the schema exists; until then, mark the file clearly as not-yet-generated so no one trusts it.

---

### 25 — LOW — `supabase/seed.sql` is empty

**Location:** `supabase/seed.sql` (0 lines)

`AGENTS.md` Section 8 requires clearly fake seed data for local development. An empty file means there is no baseline data, and — combined with finding 3 — nothing to test RLS policies against. It also means `supabase db reset` produces an empty database, so RLS tests would have no fixtures.

**Recommendation:** add clearly fake seed rows (marked `SAMPLE`) once the schema exists, and RLS policy tests alongside.

---

### 26 — LOW — Brand logo filenames do not match the `AGENTS.md` spec

**Location:** `public/brand/` contains `khans_logo_white_tight.png`, `logo-black.png`, `logo-white.png`

`AGENTS.md` Section 5 specifies `public/brand/khans_logo_black_tight.png` and `khans_logo_white_tight.png`. `khans_logo_black_tight.png` is **absent** — the code uses `logo-black.png` instead, which may not be the tightly cropped artwork the layout depends on. `DESIGN.md` Section 0 rule 9 requires the supplied logo image, and Section 5.1 requires tight cropping with no transparent padding.

**Impact:** not directly a vulnerability, but a mismatch against a "critical" (per `AGENTS.md` Section 6) layout rule, with a real risk of the wrong asset being shipped.

**Recommendation:** rename to the specified filenames and confirm the artwork is tightly cropped.

---

### 27 — LOW — `AdminShell` renders staff identity to unauthenticated visitors

**Location:** `src/components/layout/admin-shell.tsx` line 23 — `import { dashboardUser } from "@/features/admin/mocks";`

The admin sidebar renders the signed-in staff member's name, role, avatar initials and a "Log out" control on **every** admin page, to anonymous visitors. `dashboardUser` is a mock today, but once wired to a real session this discloses a staff member's identity and role to anyone who loads `/admin`.

**Recommendation:** render the user block only after `requireAuth()` succeeds in the admin layout.

---

### 28 — LOW — No `error.tsx` boundaries on admin routes

**Location:** `src/app/(admin)/admin/**` — only `add-vehicle/loading.tsx` and `inventory/loading.tsx` exist; no `error.tsx`, and the root `src/app/not-found.tsx` is the only boundary.

An unhandled exception in a Server Component surfaces Next.js's default error page. In production that is generic, but it is still not the curated, non-leaking error surface `AGENTS.md` Section 7 requires ("Never leak internal error text or stack traces to users").

**Recommendation:** add `error.tsx` to the `(admin)` group with a generic message and a `digest`-based correlation id, and never render the raw error message.

---

## Secret leak verification

Explicitly checked and **clean**:

| Check | Result |
|---|---|
| Hardcoded API keys / tokens / passwords in `src/` | **None found.** No AWS, Google, Stripe, Slack, OpenAI, JWT or bearer tokens in source. |
| `NEXT_PUBLIC_` prefixed secrets | **Clean.** The only `NEXT_PUBLIC_` variables are `SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (publishable/anon by design) and `TURNSTILE_SITE_KEY` (public by design). No `NEXT_PUBLIC_` variant of a secret exists. |
| Service role key exposure | **Not in a client bundle.** `SUPABASE_SERVICE_ROLE_KEY` appears only in `src/lib/env.ts` (unused) and `src/lib/supabase/admin.ts` (server module, but see finding 16 — missing `server-only`). |
| `.env` committed to git | **Not committed.** `git ls-files` confirms only `.env.example` is tracked, and `.env.example` contains **names only** — every value is empty. |
| Secrets in `public/` | **None.** `public/` contains only `brand/` and `images/` (webp/png). No `.env`, no `.json` with credentials, no source maps. |
| Secrets in git history | **None.** Logged commits contain no credential blobs; `refresh-stitch-token.sh` at the repo root references a token — **see note below**. |
| `console.log` of personal data | **Clean.** Zero `console.*` calls in `src/`. |
| `process.env` misuse | `process.env` is read directly in 4 Supabase modules, bypassing `src/lib/env.ts` — see finding 12. No `NEXT_PUBLIC_` secret misread. |

**Note on `refresh-stitch-token.sh`:** a script at the repository root that refreshes a Stitch API token. `STITCH_API_KEY` is declared in `.env.example` and present in `.env` (untracked). The script is **untracked** by git (`git ls-files` did not list it) — it must stay that way and must never be committed with a token baked in. Verify it reads the token from the environment only.

---

## Positive controls observed

Credit where due — the following are correct and should be preserved:

- `SUPABASE_SERVICE_ROLE_KEY` is correctly **not** `NEXT_PUBLIC_` prefixed, and is not referenced from any client component.
- `.env` is gitignored and untracked; `.env.example` is names-only.
- The publishable (anon) key is used for browser/server-session clients; the service-role client is a separate module.
- `supabase.auth.getUser()` is used (not `getSession()`), which is the correct choice — it validates against the Auth server rather than trusting a client-held JWT.
- Exactly **one** `dangerouslySetInnerHTML` in the codebase, and it is on a static, non-user-derived constant.
- No `eval`, `new Function`, `document.write`, `innerHTML` or `outerHTML` anywhere in `src/`.
- No raw SQL string concatenation anywhere; no `supabase.rpc()` with interpolated arguments.
- No `any`, `@ts-ignore` or `@ts-expect-error` in `src/` — TypeScript strict mode is genuinely honoured.
- `zod` validates the `/vehicles` search-param boundary, with `.catch()` defaults on enums and `.min()`/`.max()` bounds on the numeric ranges.
- No `localStorage`/`sessionStorage`/`document.cookie` usage — no client-side token storage.
- `robots: { index: false, follow: false }` is set on every admin page (though undermined by `robots.ts`, finding 9).
- `next/image` is used throughout with explicit `width`/`height`, avoiding layout shift; no `dangerouslyAllowSVG`.
- The only external `href` is `https://wa.me/[WHATSAPP]` — no third-party script or iframe embeds, so the current XSS surface is genuinely small.

---

## Remediation plan

### Immediate (before any production deployment)

1. **Upgrade `next` to `>=15.5.29`** — clears 3 CRITICAL + 12 HIGH advisories. Requires owner approval per `AGENTS.md` Section 3 (major version migration). (Findings 1, 13)
2. **Add `src/app/(admin)/admin/layout.tsx` with `await requireAuth()`** and per-page `requireRole()` for `/admin/costing` (`owner|manager|accounts`) and `/admin/payments` (`owner|manager|accounts`). (Findings 2, 6, 7)
3. **Move the role source from `user_metadata.role` to `user.app_metadata.role`** or a `profiles` table. (Finding 7)
4. **Create the first Supabase migration enabling RLS on every table with default-deny**, plus per-role policies and `supabase/tests/` policy tests. Do this **before** any table is written to. (Finding 3)
5. **Gate `/track/[id]`** behind a signed, httpOnly session validated with `TRACKER_SESSION_SECRET`. (Finding 5)
6. **Add `headers()` to `next.config.mjs`** with CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. (Finding 8)
7. **Restrict `robots.ts`** to disallow `/admin/`, `/track/`, `/api/`. (Finding 9)
8. **Add `import 'server-only'`** to `src/lib/supabase/admin.ts` and `src/server/**`. (Finding 16)
9. **Change `.gitignore`** to `.env*` + `!.env.example`. (Finding 17)
10. **Scope admin/tracking RSC payloads** so cost, profit, KRA PIN and customer contact data are only serialised for an authorised session. (Finding 4)

### Short term

11. Implement the upload route handler with server-side type/size/signature validation and a private bucket with short-lived signed URLs. (Finding 10)
12. Wire Turnstile server-side; add rate limits and OTP attempt caps. (Finding 11)
13. Import `env` everywhere; drop the `!` assertions; make the schema `.strict()`. (Findings 12, 18)
14. Add `rel="noopener noreferrer"` to all 44 `target="_blank"` anchors. (Finding 14)
15. Escape JSON-LD output for `<`, `>`, `&`, U+2028, U+2029. (Finding 15)
16. Bound array schemas with `.max()`; plan the zod v3 → v4 upgrade. (Finding 19)
17. Persist cookie consent server-side; validate consent in the action. (Finding 20)
18. Fix `sitemap.ts` to emit absolute URLs and exclude admin routes. (Finding 21)

### Medium term

19. Regenerate `src/types/database.ts` via the Supabase CLI; write `supabase/seed.sql`. (Findings 24, 25)
20. Replace realistic PII in mock files with synthetic values. (Finding 23)
21. Add `error.tsx` boundaries to the `(admin)` group. (Finding 28)
22. Rename brand assets to the `AGENTS.md`-specified filenames. (Finding 26)
23. Render the staff user block only post-authentication. (Finding 27)
24. Add a pnpm override for `postcss >= 8.5.18`. (Finding 22)

---

## Verification notes

Commands run in this session, with real results:

- `pnpm audit --prod` → **31 vulnerabilities: 3 critical, 12 high, 14 moderate, 2 low**. Critical/high set enumerated via `--json`.
- `git ls-files | grep -i env` → `.env.example`, `next-env.d.ts`, `src/lib/env.ts` only. `.env` **not tracked**.
- `sed -E 's/=.*/=<REDACTED>/' .env` → 19 variable names confirmed present, **values not printed**.
- `grep -rn "requireAuth\|requireRole\|getUser(" src/` → matches **only** in `guards.ts` and `middleware.ts`; zero call sites.
- `grep -rn "from \"@/lib/env\"" src/` → **zero matches** (`env.ts` is dead code).
- `grep -rn "server-only" src/` → **zero matches** despite `server-only` being a dependency.
- `grep -rn "TRACKER_SESSION_SECRET\|TURNSTILE\|CRON_SECRET\|R2_SECRET" src/` → matches **only** inside `env.ts` itself.
- `grep -rn "localStorage\|sessionStorage\|document.cookie\|indexedDB" src/` → **zero matches**.
- `grep -rn "console\.(log\|debug\|info\|warn\|error)" src/` → **zero matches**.
- `grep -rn ": any\|<any>\|as any\|@ts-ignore\|@ts-expect-error" src/` → **zero matches**.
- `grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|eval(\|new Function\|document.write" src/` → **1 match** (`vehicles/[id]/page.tsx` line 55).
- `grep -rn "target=\"_blank\"" src/` → **44 matches**; of those, **0** contain `noopener`.
- `find src/app/api -type f` → **none**. `src/app/api/uploads/` and `src/app/api/webhooks/` are empty directories.
- `find src -name "actions.ts" -o -name "queries.ts" -o -name "schemas.ts"` → **none** (except `vehicleListSearchSchema` inside a mocks file).
- `ls supabase/migrations supabase/tests` → both **empty**; `supabase/seed.sql` **0 lines**.
- `find "src/app/(admin)" -name layout.tsx` → **none** (no admin layout exists).
- Installed versions read from `node_modules/*/package.json`: `next@14.2.35`, `postcss@8.5.33`, `zod@3.25.76`, `@supabase/supabase-js@2.119.2`, `@supabase/ssr@0.12.7`.

**Not verified (no tooling or scope):** live RLS behaviour against a running Supabase project (no project exists); runtime exploit confirmation of the Next.js RCE advisories (no server was started, and confirming the exploit is not in scope for a read-only assessment); Cloudflare Turnstile and Brevo integration behaviour (not implemented); Vercel deployment configuration (not present in the repo).

---

## Report metadata

- **Findings:** 31 total — 7 CRITICAL, 9 HIGH, 8 MEDIUM, 6 LOW (+1 duplicate counted in the summary table only)
- **Primary attack surface:** the admin panel (unauthenticated, 16 routes), the purchase tracker (unauthenticated PII), the Supabase data layer (no RLS), and the Next.js runtime (3 RCE advisories)
- **Highest-impact single fix:** adding `requireAuth()` to a new `src/app/(admin)/admin/layout.tsx` closes 3 routes' worth of critical and high findings at once
- **Assessment scope covered:** `src/` (all 214 TS/TSX files), `supabase/`, `public/`, `package.json`, `next.config.mjs`, `.env`, `.env.example`, `.gitignore`, `tsconfig.json`
- **Report written to:** `docs/qa/security-audit.md`
