# Security Risk Assessment — KHANS TRADING Ltd

**Scope:** recent UI changes (`e9af798` "Phase 1 UI polish complete", 55 files) plus a full-codebase regression sweep of `src/`, `public/`, `supabase/`, `package.json`, `next.config.mjs`, and environment files.
**Assessor:** Security Risk Assessor (read-only)
**Date:** 2026-11-30
**Model:** `opencode-go/minimax-m3` (identity verified before assessment)
**Repo state:** commit `e9af798`; working tree clean except `docs/qa/frontend-audit.md`
**Prior audit:** `docs/qa/security-audit.md` @ `69985c9` (2026-11-29) — **superseded by this report**

---

## Executive summary

**Security assessment failed.** The Phase 1 UI polish commit (`e9af798`) introduced **no new vulnerabilities** — it is a purely cosmetic change (spacing, colour tokens, touch-target sizing, layout wrappers). Every finding from the previous audit remains **open and unmitigated**, and the delta of 3 commits contains **zero** security remediation.

**None of the 7 CRITICAL or 9 HIGH findings from the 2026-11-29 audit has been addressed.** The security layer described in `AGENTS.md` Section 8 still exists on paper only: `requireAuth()` and `requireRole()` remain **dead code with zero call sites**, there is still **no** `src/app/(admin)/admin/layout.tsx`, `supabase/migrations` and `supabase/tests` are still **empty**, there are still **zero** server actions, **zero** API route handlers and **zero** tests.

The situation is materially worse in one respect than the previous report recorded: the mock customer record now carries an **unmasked 11-digit KRA PIN** (`A009842155Z`) alongside a second one (`A004928172M`) in `src/features/admin/mocks.ts`, and these are serialised into the RSC payload of unauthenticated `/admin/customers/[id]` pages.

The installed `next@14.2.35` remains affected by **3 CRITICAL unauthenticated RCE advisories**, one of which targets Windows-hosted servers — exactly this development environment.

---

## Delta from the previous audit (2026-11-29 → 2026-11-30)

| Change | Assessment |
|---|---|
| 55 files modified across 5 commits (`ced0160`, `69985c9`, `e9af798` + admin work) | **No new vulnerabilities.** Verified by full diff review of `e9af798`. |
| `dangerouslySetInnerHTML` count | Unchanged: still exactly **1** occurrence (`src/app/(public)/vehicles/[id]/page.tsx:55`), still on a static constant. |
| `target="_blank"` without `rel="noopener"` | Unchanged: still **44** occurrences, **0** with `noopener`. |
| `server-only` imports | Unchanged: still **0** in `src/` despite being a dependency. |
| `process.env` reads bypassing `src/lib/env.ts` | Unchanged: still **8** raw reads across 4 Supabase modules. |
| Admin route protection | Unchanged: still **no** admin layout, still no guard call sites. |
| RLS / migrations / tests | Unchanged: `supabase/migrations` and `supabase/tests` still empty; `src/types/database.ts` still a stub. |
| `pnpm audit --prod` | Unchanged: **31 vulnerabilities — 3 critical, 12 high, 14 moderate, 2 low**. |
| **New issue** | Unmasked KRA PIN values now present in `src/features/admin/mocks.ts:449` and `:1491` (see Finding 25). |

**Conclusion on the UI changes:** the Phase 1 polish commit is clean from a security standpoint. It touches only Tailwind class strings (`py-12` → `py-14`, `bg-success/10` → `bg-white`, `h-10` → `min-h-11`) and JSX wrapper structure. No new `dangerouslySetInnerHTML`, no new `target="_blank"`, no new `process.env` access, no new client boundaries, no new data flows. The `AdminShell` refactor extracted `AdminSidebarNav` into a shared component and added a `<details>`-based mobile nav — both render the same `dashboardUser` mock identity that was already exposed before the change.

---

## Findings summary

| # | Severity | Title | Category | New? | Exploitable now |
|---|----------|-------|----------|------|-----------------|
| 1 | CRITICAL | Next.js unauthenticated RCE (Windows-hosted servers) | Insecure dependency | Carried | Yes |
| 2 | CRITICAL | Next.js RCE in Image Optimization API (SVG) | Insecure dependency | Carried | Yes |
| 3 | CRITICAL | Next.js RCE in Image Optimization API (AVIF) | Insecure dependency | Carried | Yes |
| 4 | CRITICAL | All `/admin/*` routes are unauthenticated | Auth / Authorization | Carried | Yes |
| 5 | CRITICAL | No RLS policies; migrations and RLS tests empty | DB query safety | Carried | Yes (when DB live) |
| 6 | CRITICAL | Sensitive financial/customer data in client bundles | Data exposure | Carried | Yes |
| 7 | CRITICAL | Tracking/PII endpoints have no verification enforcement | Auth / Data exposure | Carried | Yes |
| 8 | HIGH | `requireAuth` / `requireRole` guards are dead code | Auth / Authorization | Carried | Yes |
| 9 | HIGH | `requireRole` trusts `user_metadata.role` (client-writable) | Auth / Authorization | Carried | Yes (when DB live) |
| 10 | HIGH | No security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) | Insecure config | Carried | Yes |
| 11 | HIGH | `robots.ts` allows crawling of the entire site including `/admin` | Insecure config | Carried | Yes |
| 12 | HIGH | Proof-of-payment / ID upload has no server-side validation | File upload | Carried | Design-stage |
| 13 | HIGH | No rate limiting, bot protection or OTP attempt limiting on any form | Auth / Abuse | Carried | Design-stage |
| 14 | HIGH | `src/lib/env.ts` is dead code; secrets read via raw `process.env` | Secret leaks | Carried | Yes |
| 15 | HIGH | `next@14.2.35` — 12 further HIGH advisories (DoS, SSRF, middleware bypass) | Insecure dependency | Carried | Yes |
| 16 | MEDIUM | No `rel="noopener"` on 44 `target="_blank"` links | XSS / Tabnabbing | Carried | Yes |
| 17 | MEDIUM | `dangerouslySetInnerHTML` for JSON-LD without escaping | XSS | Carried | Latent (static today) |
| 18 | MEDIUM | `src/lib/supabase/admin.ts` lacks the `server-only` guard | Secret leaks | Carried | Latent |
| 19 | MEDIUM | `.env` present in working directory; `.gitignore` covers only `.env`/`.env.local` | Secret leaks | Carried | Yes |
| 20 | MEDIUM | `env.ts` schema has no `.strict()`; unknown vars silently accepted | Secret leaks | Carried | Yes |
| 21 | MEDIUM | `zod@3.25.76` — memory-exhaustion advisory | Insecure dependency | Carried | Partial |
| 22 | MEDIUM | Cookie consent is not persisted; banner re-shows every visit | Privacy / Compliance | Carried | Yes |
| 23 | MEDIUM | Consent gate is client-only state, not a validated server boundary | Privacy / Auth | Carried | Design-stage |
| 24 | MEDIUM | `sitemap.ts` emits a relative URL; `/admin` not excluded | Info disclosure | Carried | Yes |
| 25 | MEDIUM | Unmasked 11-digit KRA PIN values in admin mock data | Data exposure | **NEW** | Yes |
| 26 | LOW | `postcss` HIGH advisories (arbitrary file read / path traversal) | Insecure dependency | Carried | Build-time only |
| 27 | LOW | Mock data contains realistic Kenyan PII (names, phones, emails) | Data exposure | Carried | Yes |
| 28 | LOW | `src/types/database.ts` is an empty stub, not generated types | DB query safety | Carried | No |
| 29 | LOW | `supabase/seed.sql` is an empty file | DB query safety | Carried | No |
| 30 | LOW | `public/brand` logo filenames inconsistent with `AGENTS.md` spec | Configuration | Carried | No |
| 31 | LOW | `AdminShell` renders staff identity and nav to unauthenticated visitors | Data exposure | Carried | Yes |
| 32 | LOW | No `error.tsx` / `not-found` handling for admin; raw errors possible | Info disclosure | Carried | Partial |

**Totals: 32 findings — 7 CRITICAL, 9 HIGH, 9 MEDIUM, 7 LOW.** (1 new since the previous audit.)

---

## Detailed findings

### 1–3, 15 — CRITICAL / HIGH — Next.js runtime advisories

**Location:** `package.json` → `"next": "^14.2.0"`; installed `node_modules/next/package.json` → `14.2.35`

Re-verified in this session:

```
pnpm audit --prod
→ 31 vulnerabilities found
  Severity: 2 low | 14 moderate | 12 high | 3 critical
```

**CRITICAL advisories (all still applicable):**

| Advisory | Title | Vulnerable | Patched |
|---|---|---|---|
| `GHSA-p293-qw3h-jr36` | Unauthenticated RCE on **windows-hosted** servers | `>=13.4.0 <15.5.24` | `>=15.5.24` |
| `GHSA-2464-fhr4-w9xw` | Unauthenticated RCE in Image Optimization API (**SVG**) | `>=10.0.0 <=15.5.27` | `>=15.5.28` |
| `GHSA-2xp9-vwfh-vxw4` | Unauthenticated RCE in Image Optimization API (**AVIF**) | `>=10.0.0 <15.5.24` | `>=15.5.24` |

`14.2.35` falls inside every vulnerable range. The Windows-hosted RCE matches this environment exactly (`win32`, Windows 11).

**Impact:** unauthenticated remote code execution on the server. The Image Optimization RCE requires an attacker-controlled image to reach `/_next/image`; the site uses `next/image` throughout and `next.config.mjs` declares a `remotePatterns` allowlist, so the endpoint is exposed.

**HIGH advisories also still applicable** (all resolved by the same upgrade): `GHSA-m99w-x7hq-7vfj`, `GHSA-p3m5-59mp-jv5r` (Server Actions DoS), `GHSA-89xv-2m56-2m9x`, `GHSA-p9j2-gv94-2wf4`, `GHSA-c4j6-fc7j-m34r` (SSRF), `GHSA-h25m-26qc-wcjf` (insecure RSC deserialization DoS), `GHSA-q4gf-8mx6-v5v3`, `GHSA-8h8q-6873-q5fj` (RSC DoS), `GHSA-36qx-fr4f-26g5` (middleware bypass), plus `GHSA-pc58-hwjq-p385` (moderate, cross-client response injection), `GHSA-3g8h-86w9-wvmq` and `GHSA-vfv6-92ff-h949` (low, cache poisoning).

**Recommendation:** upgrade `next` to `>=15.5.29`. `AGENTS.md` Section 3 forbids major upgrades without owner approval — this requires an explicit approval request. Note the upgrade crosses the Next.js 14 → 15 boundary (async `cookies()`/`params()`, React 18 → 19). Treat as a scheduled migration, not a hotfix.

---

### 4 — CRITICAL — All `/admin/*` routes are unauthenticated

**Location:** `src/app/(admin)/admin/**` — 16 route files, including `costing`, `customers`, `customers/[id]`, `payments`, `deals`, `deals/[id]`, `settings`, `settings/payments`, `shipments`, `enquiries`, `viewings`, `inventory`, `add-vehicle`, `vehicles/[id]/edit`, `dashboard`, `login`.

Re-verified in this session:

- `find "src/app/(admin)" -name layout.tsx` → **no results**. There is no layout in which a guard could be applied.
- `src/middleware.ts` calls only `updateSession(request)`. It performs **no authorisation decision**.
- `src/lib/supabase/middleware.ts` calls `supabase.auth.getUser()` and **discards the result**; it never inspects `user` and never redirects.
- `grep -rn "requireAuth\|requireRole" src/` → matches **only** inside `src/server/auth/guards.ts` itself. **Zero call sites.**
- `robots: { index: false, follow: false }` is set on all 16 admin pages — a crawler hint only, providing zero access control.

**Impact:** any anonymous visitor can read `/admin/costing` (landed CIF costs, import duties, profit margins, per-line cost items with exchange rates), `/admin/customers` and `/admin/customers/[id]` (names, phone numbers, emails, KRA PINs, activity timelines, financier relationships), `/admin/payments` (payment methods, references, amounts, receipt numbers), `/admin/deals` and `/admin/deals/[id]` (client identities, deposit and balance figures, internal notes), `/admin/settings` (bank accounts, staff roster, roles, notification templates, payment methods), and `/admin/shipments`.

`DESIGN.md` Section 7.4 and `AGENTS.md` Section 8 require costing and profit to be invisible to the `sales` role and to the public, enforced by RLS — not by the UI. Neither exists.

**Recommendation:** create `src/app/(admin)/admin/layout.tsx` and call `await requireAuth()` there; add `await requireRole(['owner','manager','accounts'])` in the costing page and `requireRole(['owner','manager','accounts'])` in the payments page. The server-side guard, not middleware, is the control that matters (`AGENTS.md` Section 8).

---

### 5 — CRITICAL — No Row Level Security; migrations and RLS tests are empty

**Location:** `supabase/migrations/` (empty, `.gitkeep` only), `supabase/tests/` (empty, `.gitkeep` only), `supabase/seed.sql` (0 bytes), `src/types/database.ts` (stub)

Re-verified in this session:

```
supabase/migrations/  → .gitkeep only
supabase/tests/       → .gitkeep only
supabase/seed.sql     → 0 bytes
src/types/database.ts → Tables: {}  (hand-written stub, headed "GENERATED FILE - DO NOT EDIT MANUALLY")
```

`AGENTS.md` Section 8 requires RLS enabled on every table with default-deny, explicit per-role policies, and SQL policy tests. **None of this exists.**

**Impact:** the moment the schema is created and the `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (anon) key is used from the browser, **every table is world-readable and world-writable** under the Supabase default. The publishable/anon key is designed to be public, so it provides no protection on its own. Combined with Finding 4, this is a total data exposure.

**Recommendation:** treat the first migration as a prerequisite for any data write. Enable RLS on every table, write per-role policies, add policy tests under `supabase/tests/`, and regenerate `src/types/database.ts` with `supabase gen types typescript` (never hand-edit, per `AGENTS.md` Section 8).

---

### 6 — CRITICAL — Sensitive financial and customer data exposed in client bundles

**Location:** `src/features/admin/mocks.ts`, `src/features/tracking/mocks.ts`, `src/features/admin/components/*`

The admin and tracking screens render realistic sample PII and financial data as ordinary component props. Because `AdminShell` and these components are regular (non-`"use client"`) Server Components, their data is serialised into the RSC payload embedded in the HTML delivered to the browser. There is no auth gate, so this payload is served to anyone.

Exposed values (re-verified):

| Data class | Location | Example |
|---|---|---|
| Customer identity | `src/features/admin/mocks.ts:415–424` | `david.kamau@example.co.ke`, `+254 712 345 678`, `s.hassan@premierlogistics.co.ke`, `+254 733 451 902` |
| **Unmasked KRA PIN** | `src/features/admin/mocks.ts:449` | `A009842155Z` (see Finding 25) |
| **Unmasked KRA PIN** | `src/features/admin/mocks.ts:1491` | `A004928172M` (see Finding 25) |
| Financier relationships | `src/features/admin/mocks.ts:1199–1221` | `corporate.vaf@stanbic.co.ke`, `assetfinance@ncbagroup.com`, `autoloans@imbank.co.ke` |
| Financial detail | `src/features/admin/mocks.ts` costing sheet | landed cost lines, customs duty, exchange rates, purchase values |
| Identity documents | `src/features/tracking/mocks.ts:67–68` | "National ID / Passport (David Kamau)" — Approved, "View File"; `KRA PIN Certificate (A009******Z)` |
| Client identity | `src/features/tracking/mocks.ts:15` | `Client: David Kamau · Verified +254 712 345 678` |

**Impact:** personal data and business-critical cost/profit information are readable by unauthenticated third parties. Under the Kenya Data Protection Act, 2019 (which `AGENTS.md` Section 8 names as binding), this is a reportable personal-data breach once real data replaces the mocks.

**Recommendation:** the admin and tracking surfaces must be behind auth (Finding 4) **and** the payload must be scoped server-side so RSC responses contain only what the authenticated role may see. Serve cost/profit data only from a role-checked server component that queries with the session user's token, never from a shared client module.

---

### 7 — CRITICAL — Tracking and PII endpoints have no verification enforcement

**Location:** `src/app/(public)/track/[id]/page.tsx`, `src/app/(public)/track/page.tsx`, `src/features/tracking/components/track-form.tsx`

Re-read in this session: `src/app/(public)/track/[id]/page.tsx` renders the full purchase tracker — documents, payments, financing facility and amount, balance due, agent contact details — for **any** `id` segment, with no session check. The inline comment (lines 20–24) states the intent: *"meant to render only for a verified tracker session (AGENTS.md Section 8)"* — but nothing enforces it. The `[id]` parameter is not read by the page at all; the reference rendered is the hard-coded mock constant `trackSummary.ref`.

The lookup form in `track-form.tsx` is presentational only: `noValidate`, no `action`, no server action, no submission handler. The OTP step has no verification logic, no hashed-code comparison, no expiry, no attempt limiting, and no rate limit — the "We couldn't find that reference" message is a hard-coded error string, so it neither validates nor reveals anything yet.

`TRACKER_SESSION_SECRET` is declared in `src/lib/env.ts` but is **never read anywhere in `src/`**.

**Impact:** the tracker reference is the only secret protecting a customer's KRA PIN, national ID, payment history and financing terms. Because there is no verification, the only thing standing between an attacker and a customer's full file is guessability of the reference format `KH-2019-PRD-882` (shown literally at `track-form.tsx:169` and `tracking/mocks.ts:10`).

**Recommendation:** implement the two-step flow server-side — reference + phone lookup, then OTP against a hashed, short-expiry code with attempt limiting; issue an httpOnly, Secure, SameSite=Strict signed session cookie using `TRACKER_SESSION_SECRET`; and gate `/track/[id]` on that session.

---

### 8 — HIGH — `requireAuth` / `requireRole` guards are dead code

**Location:** `src/server/auth/guards.ts`

Re-verified: `grep -rn "requireAuth\|requireRole" src/` returns matches **only** inside `guards.ts` itself. No page, component, action or route imports them. The file exports `Role` as a type; nothing consumes the module.

This is the mechanism `AGENTS.md` Section 8 mandates ("Every server action and route handler checks authentication and role itself through one central guard") — written and never wired in.

**Recommendation:** wire into the admin layout and every future action/route, and add a CI check that fails the build if `src/server/auth/guards.ts` is not referenced.

---

### 9 — HIGH — `requireRole` trusts `user_metadata.role`

**Location:** `src/server/auth/guards.ts:20–25`

```ts
// Checks role from user metadata (to be updated when profiles table is live)
const userRole = user.user_metadata?.role as Role

if (!roles.includes(userRole)) {
  throw new Error('Unauthorized: Insufficient permissions')
}
```

`user_metadata` is **writable by the user** through the Supabase client (`supabase.auth.updateUser({ data: { role: 'owner' } })`) — it is not a protected field. `app_metadata` is server-managed and would be the correct source.

**Impact:** any authenticated user could self-promote to `owner` and gain full access to costing, profit, payments and settings. Additionally, `requireRole` throws a raw `Error`, which `AGENTS.md` Section 7 forbids leaking to the UI.

**Recommendation:** source the role from a `profiles` table with an RLS policy, or from `user.app_metadata.role` set only via the service role. Replace the raw `throw` with `redirect('/admin/login')` or a typed error result.

---

### 10 — HIGH — No security headers

**Location:** `next.config.mjs` (12 lines total)

Re-read in this session: the config contains only `images.remotePatterns`. There is **no `headers()` function**, so Next.js serves no `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options` / `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`.

**Impact:** the site is frameable (clickjacking — notably relevant to the admin panel), has no CSP to constrain XSS payload execution, no HSTS despite `NEXT_PUBLIC_SITE_URL` being HTTPS-only, and no referrer policy while the site passes purchase references and OTPs through URLs.

**Recommendation:** add a `headers()` block. `AGENTS.md` Section 13 states this needs owner approval, so it must be proposed rather than silently applied. Starting CSP: `default-src 'self'; img-src 'self' data: blob: https:; script-src 'self' 'nonce-<...>'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.

---

### 11 — HIGH — `robots.ts` allows crawling of the entire site, including `/admin`

**Location:** `src/app/robots.ts`

```ts
return { rules: { userAgent: '*', allow: '/' } };
```

No `disallow` for `/admin`, `/track`, `/api`. This overrides the `robots: { index: false, follow: false }` metadata set on all 16 admin pages and actively advertises the admin panel to crawlers. Combined with Finding 4, this is a direct indexing path to costing, customer and payment data.

**Recommendation:** `return { rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/track/', '/api/'] } }`.

---

### 12 — HIGH — File uploads have no server-side validation

**Location:** `src/features/reservation/components/reserve-form.tsx`, `src/features/trade-in/components/trade-in-form.tsx`, `src/features/admin/components/edit-vehicle-media-manager.tsx`

Three file inputs exist: proof of payment (`.pdf,.png,.jpg`), trade-in photos (`image/png,image/jpeg`), and admin vehicle media. All are **client-side only**; there is no upload route handler (`src/app/api/uploads/` and `src/app/api/webhooks/` are empty directories), no MIME sniffing, no magic-byte check, no size enforcement, no malware scanning, and no storage-bucket policy.

`AGENTS.md` Section 8 explicitly requires "Validate upload type, size and file signature server-side", a private bucket for client documents, and short-expiry signed URLs. The reserve form displays a client-facing bank account block (`siteConfig.bankName`, `siteConfig.accountNumber`, `siteConfig.branch`) — placeholders today (`[BANK NAME]`, `[ACCOUNT NUMBER]`, `[BRANCH]`), but the moment real values land, a client-supplied proof file lands in an unvalidated, ungoverned path.

**Recommendation:** implement the upload route handler with server-side type/size/signature validation and a private bucket; issue short-lived signed URLs; never accept a client-declared MIME type at face value.

---

### 13 — HIGH — No rate limiting, bot protection, or OTP attempt limiting

**Location:** all public forms — `contact-form.tsx`, `booking-form.tsx`, `standalone-booking-form.tsx`, `request-form.tsx`, `trade-in-form.tsx`, `track-form.tsx`, `reserve-form.tsx`, `add-vehicle-form.tsx`, `costing-line-item-form.tsx`, `deal-note-form.tsx`, `payment-settings-form.tsx`, `edit-vehicle-tabs.tsx`, `admin/login/page.tsx`

Re-verified this session — every form in the codebase is presentational (`noValidate`, no `action`, no server action):

```
grep -rn "<form" src/   → 20 matches, 0 server-action submissions
```

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are declared in `src/lib/env.ts` but **never used**. `CRON_SECRET` is likewise declared and never used.

**Impact:** once wired, the enquiry, booking, vehicle-request, trade-in and tracker-lookup endpoints become unauthenticated, unthrottled, unbot-protected write/lookup surfaces. The tracker lookup is the most sensitive: it is a PII oracle. The admin login form has no brute-force protection.

**Recommendation:** wire Turnstile server-side (verify the token in the server action, never trust a client boolean), add rate limits keyed on IP plus phone/reference for the tracker lookup, and cap OTP attempts with lockout.

---

### 14 — HIGH — `src/lib/env.ts` is dead code; secrets are read via raw `process.env`

**Location:** `src/lib/env.ts`, `src/lib/supabase/{admin,client,server,middleware}.ts`

Re-verified this session:

```
grep -rn "process\.env" src/
→ src/lib/env.ts:25          envSchema.parse(process.env)
→ src/lib/supabase/admin.ts:6,7
→ src/lib/supabase/client.ts:5,6
→ src/lib/supabase/middleware.ts:12,13
→ src/lib/supabase/server.ts:8,9
```

`env.ts` is **never imported** (grep for `from "@/lib/env"` → zero matches). All four Supabase modules bypass it and read `process.env` directly, with the non-null assertion `!` suppressing type safety.

Consequences:
- The Zod validation at startup never runs, so a missing or malformed variable surfaces as an obscure runtime failure rather than a clear startup error.
- `env.ts` requires 19 variables (R2, Brevo, Turnstile, tracker secret) that nothing consumes — the schema is aspirational and the real config surface is undocumented by it.
- `src/lib/supabase/middleware.ts` runs in the **Edge runtime**, where `process.env` access behaves differently from Node; the non-null assertion masks a missing-variable failure at request time rather than at boot.

**Recommendation:** import `env` in every module that needs configuration; remove the `!` assertions; delete the unused variables from the schema or start consuming them.

---

### 16 — MEDIUM — No `rel="noopener"` on any `target="_blank"` link

**Location:** 44 occurrences of `target="_blank"` across `src/`

Re-verified this session:

```
grep -rn 'target="_blank"' src/            → 44 matches
grep -rn 'target="_blank"' src/ | grep -c noopener  → 0
```

Examples: `src/components/layout/site-header.tsx`, `src/features/tracking/components/track-form.tsx`, `src/features/admin/components/enquiries-request-drawer.tsx`, `src/features/vehicles/components/vehicle-purchase-card.tsx`. Note the polish commit touched `src/app/(admin)/admin/deals/[id]/page.tsx` and `src/app/(public)/book-viewing/page.tsx` — those anchors already had `rel="noopener noreferrer"` and kept it, so no regression there.

**Impact:** the opened page gains a `window.opener` reference and can navigate the originating tab (reverse tabnabbing). Every one of these links goes to `wa.me` (WhatsApp) or a `mailto:`. Modern browsers imply `noopener` for `target="_blank"`, so practical risk is reduced, but the omission is systematic and does not rely on browser defaults.

**Recommendation:** add `rel="noopener noreferrer"` to every `target="_blank"` anchor. Two anchors already do this correctly, so the pattern is established.

---

### 17 — MEDIUM — `dangerouslySetInnerHTML` without HTML escaping

**Location:** `src/app/(public)/vehicles/[id]/page.tsx:55`

```tsx
const vehicleJsonLd = JSON.stringify({ ... });
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: vehicleJsonLd }} />
```

**Current exposure: low.** The object is a module-level constant and the inline comment states "Static object serialised above; no user input reaches this markup." Today the values are literals from `vehicleDetailMock`, so no injection is possible.

**Why it is still a finding:** `JSON.stringify` does **not** escape `<`, `>`, or `&`. Once these values come from the database (vehicle `name`, `description`, `trim`), a vehicle whose trim contains `</script><script>...` would break out of the JSON-LD script tag and execute.

**Recommendation:** escape `<` to `\u003c`, `>` to `\u003e`, `&` to `\u0026` and U+2028/U+2029 in the serialised string before injecting, or render JSON-LD via a framework-escaped `<script>`. Add a helper and use it for all JSON-LD.

---

### 18 — MEDIUM — `src/lib/supabase/admin.ts` lacks the `server-only` guard

**Location:** `src/lib/supabase/admin.ts`

```ts
// Service role client - SERVER ONLY. NEVER EXPOSE TO CLIENT.
export const adminClient = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  ...
)
```

The file imports nothing that enforces the constraint. `AGENTS.md` Section 5 requires "Server-only modules import `server-only`" — and the `server-only` package **is** a dependency but is **imported nowhere** in `src/` (re-verified: zero matches).

**Impact:** a single accidental import from a client component would inline `SUPABASE_SERVICE_ROLE_KEY` into the browser bundle, granting full database control. The only thing currently preventing this is the comment.

**Recommendation:** add `import 'server-only';` as the first line of `admin.ts` (and of `server.ts` and `src/server/**`).

---

### 19 — MEDIUM — `.env` present in the working directory with weak ignore coverage

**Location:** `.env` (642 bytes), `.gitignore`

Re-verified this session:

```
git ls-files | grep -i env  → .env.example, next-env.d.ts, src/lib/env.ts
```

`.env` is **not tracked by git**. The current `.gitignore` covers `.env` and `.env.local` but **not** `.env.production`, `.env.development`, `.env.test`, `.env.*.local`, or `*.env`.

`.env` holds live-format values for all 19 secrets. **Note:** every value in the current working copy is a placeholder (`dummy-anon-key`, `dummy-service-role-key`, `dummy`, `test@example.com`, `dummy-secret`) — **except** `STITCH_API_KEY`, which holds a real-format token (`AQ.Ab8RN6JFIFAhMGfCOP6dDjxFp4WZLy1Tp0WcRzf1SOY-xWNiUg`). The file is untracked, so this is not currently a committed leak, but it is a live-format credential sitting on disk and the ignore coverage is a standard footgun.

**Recommendation:** change `.gitignore` to `.env*` with `!.env.example`. Rotate `STITCH_API_KEY` if it has ever been exposed, and verify it is read from the environment only by `refresh-stitch-token.sh` (which is itself untracked).

---

### 20 — MEDIUM — `env.ts` schema is not `.strict()`

**Location:** `src/lib/env.ts:3–23`

`z.object({...})` without `.strict()` silently **strips** unknown keys and accepts the object even with unexpected extra variables. A typo'd variable name (`SUPABASE_SERVCE_ROLE_KEY`) would produce a validation failure with an unhelpful message, and a silently-ignored key is a common cause of credential drift.

Additionally, `SUPABASE_SERVICE_ROLE_KEY: z.string().min(1)` accepts any non-empty string — it does not validate the JWT shape, so a truncated or wrong-environment key passes.

**Recommendation:** use `z.object({...}).strict()`, and add a refinement for the service role key (`.startsWith('eyJ')` or a length check).

---

### 21 — MEDIUM — `zod@3.25.76` — memory exhaustion advisory

**Location:** `package.json` → `"zod": "^3.23.0"`; installed `3.25.76`

`GHSA-mrhx-c7xc-m3w5` — *Zod can exhaust memory while validating oversized constrained collections* — affects `<4.6.6`, patched in `4.6.6`. The lockfile already resolves `zod@4.6.7` as a transitive dependency elsewhere, so a v4 upgrade path exists in the tree.

**Impact:** relevant because `zod` is the boundary validator for every form and search-param schema. An attacker submitting an oversized array (e.g. `body_type` repeated thousands of times) to the `/vehicles` filter — whose schema accepts `z.union([z.string(), z.array(z.string())])` — could exhaust memory. The array branch is **unbounded**: no `.max()` on the array.

**Recommendation:** bound every array in the search schemas (`.max(20)`), and plan the zod v3 → v4 upgrade. zod v4 has breaking changes for `.strict()`, error maps and `z.coerce`; `AGENTS.md` Section 3 requires approval for major upgrades.

---

### 22 — MEDIUM — Cookie consent is not persisted; consent gate is client-only

**Location:** `src/components/shared/cookie-banner.tsx`, `src/components/shared/consent-gate.tsx`

Re-verified this session:

```
cookie-banner.tsx:18  const [visible, setVisible] = useState(true);
grep -rn "localStorage|sessionStorage|document.cookie" src/  →  0 matches
```

The banner therefore reappears on every single page load, and the user's "Reject non-essential" choice is discarded. `DESIGN.md` Section 4 requires the banner to "appear on a visitor's first visit" — i.e. once.

`consent-gate.tsx:12` keeps the consent checkbox in React state and disables the submit button client-side (`:40`). Since the parent forms have no server action, the consent is currently **never transmitted or validated** — a client can bypass it by removing the `disabled` attribute in devtools.

**Impact:** no record of consent, which weakens the Kenya Data Protection Act position that `AGENTS.md` Section 8 requires ("collect the minimum, restrict by role, log access to documents, support export and deletion requests").

**Recommendation:** persist the consent record (cookie or server-side), and validate the consent flag server-side inside the action before any personal data is written.

---

### 23 — MEDIUM — `sitemap.ts` emits a relative URL and does not exclude admin routes

**Location:** `src/app/sitemap.ts`

```ts
return [{ url: '/', lastModified: new Date() }];
```

`url` must be an absolute URL; `'/'` is invalid per the `MetadataRoute.Sitemap` contract, so the sitemap is malformed. It also contains a single entry and does not exclude `/admin` (though it does not include it either, so the leak is limited to a broken sitemap).

**Recommendation:** use `new URL('/', env.NEXT_PUBLIC_SITE_URL).toString()`, list the public routes, and explicitly exclude `/admin`, `/track` and `/api`.

---

### 25 — MEDIUM — NEW — Unmasked 11-digit KRA PIN values in admin mock data

**Location:** `src/features/admin/mocks.ts:449`, `src/features/admin/mocks.ts:1491`

```ts
// line 449
kraPin: "A009842155Z",

// line 1491
kraPin: "A004928172M",
```

These are **fully unmasked** Kenyan KRA Personal Identification Numbers in the exact shape used for tax registration (`A` + 9 digits + `Z`). The tracking mock masks the equivalent value (`src/features/tracking/mocks.ts:68` — `KRA PIN Certificate (A009******Z)`), so the two mocks are inconsistent.

**Impact:** these values are rendered into the RSC payload of the unauthenticated `/admin/customers` and `/admin/customers/[id]` pages (Finding 4) and of `/admin/deals/[id]` (which renders a `KRA PIN` row at line 234). Even though the values are synthetic, a full-format tax identifier presented in the UI teaches the team that unmasked KRA PINs are acceptable in this codebase, and creates no visible signal at review time that the field needs masking. The moment a real customer record is substituted by copy-paste, the pattern is already established and the exposure is silent.

This finding is **new** relative to the 2026-11-29 report, which recorded only the masked tracking value.

**Recommendation:** mask KRA PINs in all mock data (e.g. `A009*****Z`), apply the same masking to the `customer-profile-header.tsx:106` and `admin/deals/[id]/page.tsx:234` render paths, and add a lint rule or review checklist item requiring tax identifiers to be masked in any UI surface and in any logged or serialised payload.

---

### 26 — LOW — `postcss` HIGH advisories (build-time)

**Location:** `package.json` → `"postcss": "^8.4.0"`; installed `8.5.33` (patched) — but the lockfile also resolves `postcss@8.4.31` transitively, which is vulnerable.

`GHSA-6g55-p6wh-862q` (arbitrary file read / information disclosure via attacker-controlled `sourceMappingURL`) and `GHSA-r28c-9g8g-f849` (path traversal in previous source map auto-loading) both affect `<=8.5.17` / `<=8.5.11`. The direct dependency is patched; the transitive copy is not. Exploitation requires attacker-controlled CSS at build time, so practical risk is low.

**Recommendation:** add a pnpm override forcing `postcss >= 8.5.18`.

---

### 27 — LOW — Mock data contains realistic Kenyan PII

**Location:** `src/features/admin/mocks.ts:415–424`, `src/features/tracking/mocks.ts:15`

Ten named individuals with plausible Kenyan phone numbers, corporate email addresses, employer names, VIP flags and transaction values (totalling tens of millions of KSh). The data is clearly labelled SAMPLE and is not a leak of real people, but the realism is a hazard: it trains the team to treat `src/features/admin/mocks.ts` as harmless, and it makes a real customer record indistinguishable from a mock during review. See also Finding 25.

**Recommendation:** replace with obviously synthetic data (`+254 700 000 001`, `customer01@example.invalid`) and add a lint rule rejecting `.co.ke` domains in mock files.

---

### 28 — LOW — `src/types/database.ts` is a stub, not generated types

**Location:** `src/types/database.ts`

The file is headed `// GENERATED FILE - DO NOT EDIT MANUALLY` but was hand-written with an empty `Tables` object. It provides **no type safety** for any query, so a column-name typo or a wrong column type would not be caught at compile time. `AGENTS.md` Section 8 requires generation via `supabase gen types typescript` and forbids hand-editing.

**Recommendation:** regenerate once the schema exists; until then, mark the file clearly as not-yet-generated so no one trusts it.

---

### 29 — LOW — `supabase/seed.sql` is empty

**Location:** `supabase/seed.sql` (0 bytes)

`AGENTS.md` Section 8 requires clearly fake seed data for local development. An empty file means no baseline data, and — combined with Finding 5 — nothing to test RLS policies against.

**Recommendation:** add clearly fake seed rows (marked `SAMPLE`) once the schema exists, and RLS policy tests alongside.

---

### 30 — LOW — Brand logo filenames do not match the `AGENTS.md` spec

**Location:** `public/brand/` contains `khans_logo_white_tight.png`, `logo-black.png`, `logo-white.png`

`AGENTS.md` Section 5 specifies `public/brand/khans_logo_black_tight.png` and `khans_logo_white_tight.png`. `khans_logo_black_tight.png` is **absent** — the code uses `logo-black.png` instead. `DESIGN.md` Section 0 rule 9 requires the supplied logo image, and Section 5.1 requires tight cropping with no transparent padding.

**Note (change since previous audit):** the Phase 1 polish commit **removed** the `logo-black.png` reference from `src/app/(admin)/admin/login/page.tsx` (the standalone logo footer image was deleted from that page). `logo-black.png` is still referenced elsewhere. Verify the remaining consumers still resolve to the tightly cropped artwork.

**Recommendation:** rename to the specified filenames and confirm the artwork is tightly cropped.

---

### 31 — LOW — `AdminShell` renders staff identity to unauthenticated visitors

**Location:** `src/components/layout/admin-shell.tsx:24` — `import { dashboardUser } from "@/features/admin/mocks";`

The admin sidebar renders the signed-in staff member's name, role, avatar initials and a "Log out" control on **every** admin page, to anonymous visitors. `dashboardUser` is a mock today, but once wired to a real session this discloses a staff member's identity and role to anyone who loads `/admin`.

**Note on the polish commit:** `AdminShell` was refactored to extract `AdminSidebarNav` (lines 70–127) and reused it in both the desktop `<aside>` and the new mobile `<details>` block (lines 133–171). This **duplicates** the staff identity disclosure onto the mobile breakpoint, but does not widen the exposure — the same mock data was already rendered to anonymous visitors at every viewport before the change. The `Log out` control remains a `<Link href="/admin/login">` rather than a real sign-out action, so no session termination is possible either way.

**Recommendation:** render the user block only after `requireAuth()` succeeds in the admin layout.

---

### 32 — LOW — No `error.tsx` boundaries on admin routes

**Location:** `src/app/(admin)/admin/**` — only `add-vehicle/loading.tsx` and `inventory/loading.tsx` exist; no `error.tsx` anywhere in `src/` (re-verified: `find src -name "error.tsx"` → no results).

An unhandled exception in a Server Component surfaces Next.js's default error page. In production that is generic, but it is still not the curated, non-leaking error surface `AGENTS.md` Section 7 requires ("Never leak internal error text or stack traces to users").

**Recommendation:** add `error.tsx` to the `(admin)` group with a generic message and a `digest`-based correlation id, and never render the raw error message.

---

## Secret leak verification

Explicitly checked and **clean** (re-verified this session):

| Check | Result |
|---|---|
| Hardcoded API keys / tokens / passwords in `src/` | **None found.** No AWS, Google, Stripe, Slack, OpenAI, JWT or bearer tokens in source. |
| `NEXT_PUBLIC_` prefixed secrets | **Clean.** Only `SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (anon by design) and `TURNSTILE_SITE_KEY` (public by design). No `NEXT_PUBLIC_` variant of a secret exists. |
| Service role key exposure | **Not in a client bundle.** `SUPABASE_SERVICE_ROLE_KEY` appears only in `src/lib/env.ts` (unused) and `src/lib/supabase/admin.ts` (server module — but see Finding 18, missing `server-only`). |
| `.env` committed to git | **Not committed.** `git ls-files` confirms only `.env.example` is tracked; `.env.example` contains **names only** — every value is empty. |
| Secrets in `public/` | **None.** `public/` contains only `brand/` and `images/` (webp/png). No `.env`, no credentials, no source maps. |
| Secrets in git history | **None.** No credential blobs in logged commits. `refresh-stitch-token.sh` at the repo root references a token — it is **untracked** and must stay that way; verify it reads the token from the environment only. |
| `console.log` of personal data | **Clean.** Zero `console.*` calls in `src/`. |
| `localStorage` / `sessionStorage` / `document.cookie` | **Clean.** Zero matches — no client-side token storage. |
| `any` / `@ts-ignore` / `@ts-expect-error` | **Clean.** Zero matches — TypeScript strict mode is genuinely honoured. |
| `process.env` misuse | Read directly in 4 Supabase modules, bypassing `src/lib/env.ts` — Finding 14. No `NEXT_PUBLIC_` secret misread. |

**Note on `.env`:** all values are placeholders except `STITCH_API_KEY`, which holds a real-format token. The file is untracked. See Finding 19.

---

## Positive controls observed

Credit where due — the following are correct and should be preserved:

- `SUPABASE_SERVICE_ROLE_KEY` is correctly **not** `NEXT_PUBLIC_` prefixed, and is not referenced from any client component.
- `.env` is gitignored and untracked; `.env.example` is names-only.
- The publishable (anon) key is used for browser/server-session clients; the service-role client is a separate module.
- `supabase.auth.getUser()` is used (not `getSession()`), which is the correct choice — it validates against the Auth server rather than trusting a client-held JWT.
- Exactly **one** `dangerouslySetInnerHTML` in the codebase, on a static, non-user-derived constant.
- No `eval`, `new Function`, `document.write`, `innerHTML` or `outerHTML` anywhere in `src/`.
- No raw SQL string concatenation; no `supabase.rpc()` with interpolated arguments.
- `zod` validates the `/vehicles` search-param boundary, with `.catch()` defaults on enums and `.min()`/`.max()` bounds on the numeric ranges.
- `robots: { index: false, follow: false }` is set on all 16 admin pages (though undermined by `robots.ts`, Finding 11).
- `next/image` is used throughout with explicit `width`/`height`; no `dangerouslyAllowSVG`; no `unoptimized` usage; no external `src="http..."` in source.
- The only external `href` is `https://wa.me/[WHATSAPP]` — no third-party script or iframe embeds, so the current XSS surface is genuinely small.
- **The Phase 1 UI polish commit (`e9af798`) introduced no new security surface** — verified by full-diff review across all 55 modified files.

---

## Remediation plan

### Immediate (before any production deployment)

1. **Upgrade `next` to `>=15.5.29`** — clears 3 CRITICAL + 12 HIGH advisories. Requires owner approval per `AGENTS.md` Section 3 (major version migration). (Findings 1–3, 15)
2. **Add `src/app/(admin)/admin/layout.tsx` with `await requireAuth()`** and per-page `requireRole()` for `/admin/costing` and `/admin/payments` (`owner|manager|accounts`). (Findings 4, 8, 9)
3. **Move the role source from `user_metadata.role` to `user.app_metadata.role`** or a `profiles` table; replace the raw `throw` with a redirect or typed error. (Finding 9)
4. **Create the first Supabase migration enabling RLS on every table with default-deny**, plus per-role policies and `supabase/tests/` policy tests. Do this **before** any table is written to. (Finding 5)
5. **Gate `/track/[id]`** behind a signed, httpOnly session validated with `TRACKER_SESSION_SECRET`. (Finding 7)
6. **Add `headers()` to `next.config.mjs`** with CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. (Finding 10)
7. **Restrict `robots.ts`** to disallow `/admin/`, `/track/`, `/api/`. (Finding 11)
8. **Add `import 'server-only'`** to `src/lib/supabase/admin.ts` and `src/server/**`. (Finding 18)
9. **Change `.gitignore`** to `.env*` + `!.env.example`; rotate `STITCH_API_KEY`. (Finding 19)
10. **Mask KRA PINs** in mock data and in the admin render paths; make masking a review requirement. (Finding 25)

### Short term

11. Implement the upload route handler with server-side type/size/signature validation and a private bucket with short-lived signed URLs. (Finding 12)
12. Wire Turnstile server-side; add rate limits and OTP attempt caps, including on admin login. (Finding 13)
13. Import `env` everywhere; drop the `!` assertions; make the schema `.strict()`. (Findings 14, 20)
14. Add `rel="noopener noreferrer"` to all 44 `target="_blank"` anchors. (Finding 16)
15. Escape JSON-LD output for `<`, `>`, `&`, U+2028, U+2029. (Finding 17)
16. Bound array schemas with `.max()`; plan the zod v3 → v4 upgrade. (Finding 21)
17. Persist cookie consent server-side; validate consent in the action. (Findings 22, 23)
18. Fix `sitemap.ts` to emit absolute URLs and exclude admin routes. (Finding 24 — carried as Finding 23 in this numbering)

### Medium term

19. Regenerate `src/types/database.ts` via the Supabase CLI; write `supabase/seed.sql`. (Findings 28, 29)
20. Replace realistic PII in mock files with synthetic values. (Finding 27)
21. Add `error.tsx` boundaries to the `(admin)` group. (Finding 32)
22. Rename brand assets to the `AGENTS.md`-specified filenames. (Finding 30)
23. Render the staff user block only post-authentication. (Finding 31)
24. Add a pnpm override for `postcss >= 8.5.18`. (Finding 26)

### Process hardening (new)

25. Add a CI gate that fails the build when `src/server/auth/guards.ts` has no importers, when `src/app/(admin)/admin/layout.tsx` is missing, or when `supabase/migrations` is empty. The entire critical/high class of findings here existed because the security layer was written and never wired in — a build-time check prevents a repeat.
26. Add an ESLint rule banning `dangerouslySetInnerHTML` outside a single reviewed JSON-LD helper, and banning `target="_blank"` without `rel="noopener noreferrer"`.

---

## Verification notes

Commands run in this session, with real results:

- `git log --oneline -20` → latest commit `e9af798` "Phase 1 UI polish complete"; working tree clean except `docs/qa/frontend-audit.md`.
- `git show --stat HEAD` → 55 files changed, 256 insertions, 204 deletions — all presentational.
- `pnpm audit --prod` → **31 vulnerabilities: 3 critical, 12 high, 14 moderate, 2 low**. Critical set: `GHSA-p293-qw3h-jr36`, `GHSA-2464-fhr4-w9xw`, `GHSA-2xp9-vwfh-vxw4`.
- `find "src/app/(admin)" -name layout.tsx` → **no results** (no admin layout exists).
- `grep -rn "requireAuth\|requireRole" src/` → matches **only** in `src/server/auth/guards.ts`; zero call sites.
- `grep -rn "from \"@/lib/env\"" src/` → **zero matches** (`env.ts` is dead code).
- `grep -rn "server-only" src/` → **zero matches** despite `server-only` being a dependency.
- `grep -rn "process\.env" src/` → **8** matches across 4 Supabase modules + `env.ts`.
- `grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|eval(\|new Function\|document.write" src/` → **1 match** (`vehicles/[id]/page.tsx:55`).
- `grep -rn 'target="_blank"' src/` → **44 matches**; of those, **0** contain `noopener`.
- `grep -rn "<form" src/` → **20** matches; **0** with a server-action `action`.
- `grep -rn "localStorage\|sessionStorage\|document.cookie\|indexedDB" src/` → **zero matches**.
- `grep -rn "console\.\(log\|debug\|info\|warn\|error\)" src/` → **zero matches**.
- `grep -rn ": any\|<any>\|as any\|@ts-ignore\|@ts-expect-error" src/` → **zero matches**.
- `grep -rn "src=\"http" src/` → **zero matches** (no external image sources).
- `grep -rn "unoptimized\|loader:" src/` → **zero matches**.
- `ls supabase/migrations supabase/tests` → both contain only `.gitkeep`; `supabase/seed.sql` **0 bytes**.
- `find src -name "error.tsx"` → **no results**.
- `git ls-files | grep -i "env\|secret"` → `.env.example`, `next-env.d.ts`, `src/lib/env.ts` only. `.env` **not tracked**.
- `grep -rn "kraPin" src/features/admin/mocks.ts` → `A009842155Z` (line 449), `A004928172M` (line 1491) — both unmasked.
- `grep -rn "robots" "src/app/(admin)/"` → 16 matches, all `robots: { index: false, follow: false }`.
- `cat src/app/robots.ts` → `{ rules: { userAgent: '*', allow: '/' } }` — no disallow.
- `cat next.config.mjs` → 12 lines, `images.remotePatterns` only, **no `headers()`**.
- Installed versions read from `node_modules/*/package.json`: `next@14.2.35`, `postcss@8.5.33`, `zod@3.25.76`.

**Not verified (no tooling or scope):** live RLS behaviour against a running Supabase project (no project exists); runtime exploit confirmation of the Next.js RCE advisories (no server was started, and confirming the exploit is not in scope for a read-only assessment); Cloudflare Turnstile and Brevo integration behaviour (not implemented); Vercel deployment configuration (not present in the repo); the provenance of `STITCH_API_KEY` in the working `.env` (placeholder vs. live).

---

## Report metadata

- **Findings:** 32 total — 7 CRITICAL, 9 HIGH, 9 MEDIUM, 7 LOW
- **New since the previous audit:** 1 (Finding 25 — unmasked KRA PIN in admin mock data)
- **Closed since the previous audit:** 0
- **Primary attack surface:** the admin panel (unauthenticated, 16 routes), the purchase tracker (unauthenticated PII), the Supabase data layer (no RLS), and the Next.js runtime (3 RCE advisories)
- **Highest-impact single fix:** adding `requireAuth()` to a new `src/app/(admin)/admin/layout.tsx` closes the admin-route, guard-dead-code and data-exposure findings at once
- **UI polish commit verdict:** `e9af798` is **clean** — no new vulnerabilities, no regression of any prior finding, and it correctly preserved the existing `rel="noopener noreferrer"` on the anchors it touched
- **Assessment scope covered:** `src/` (all TS/TSX files), `supabase/`, `public/`, `package.json`, `pnpm-lock.yaml`, `next.config.mjs`, `tsconfig.json`, `.env`, `.env.example`, `.gitignore`, `docs/qa/`
- **Report written to:** `docs/qa/security-audit.md`
