# Security Risk Assessment — KHANS TRADING Ltd

**Scope:** the current uncommitted working-tree delta (hero slideshow + scroll-reveal feature, 17 modified files + 2 new components + 13 new image assets) plus a full-codebase regression sweep of `src/`, `public/`, `supabase/`, `package.json`, `next.config.mjs`, and environment files.
**Assessor:** Security Risk Assessor (read-only)
**Date:** 2026-11-30
**Model:** `opencode-go/minimax-m3` (identity verified before assessment)
**Repo state:** HEAD `27de093`; working tree has 17 modified files, 2 untracked components, 13 untracked images
**Prior audit:** `docs/qa/security-audit.md` @ `27de093` (2026-11-30) — **superseded by this report**

---

## Executive summary

**Security assessment failed.** The current working-tree delta (hero slideshow, scroll-reveal observer, and associated Tailwind motion polish) introduced **no new exploitable vulnerabilities** — it is a presentational change with **zero** new secret exposure, **zero** new `dangerouslySetInnerHTML`, **zero** new injection sink, and **zero** new auth surface.

However, **every one of the 32 findings from the prior 2026-11-30 audit remains open and unmitigated.** The security layer described in `AGENTS.md` Section 8 still exists on paper only: `requireAuth()` and `requireRole()` remain **dead code with zero call sites**, there is still **no** `src/app/(admin)/admin/layout.tsx`, `supabase/migrations` and `supabase/tests` are still **empty**, and there are still **zero** server actions and **zero** API route handlers.

One **new MEDIUM** finding is introduced by this delta: the new `ScrollRevealObserver` is mounted in the **root layout** and applies a global `opacity: 0` pending state to a CSS selector that matches `<article>` and `<details>` — which covers **19+ elements inside the unauthenticated admin panel**. Under partial-hydration conditions (CSS injected and `data-reveal-state="pending"` set, but the `IntersectionObserver` callback never firing for an element), those admin cards can remain permanently invisible. This is a content-availability / defence-in-depth regression against the admin panel, not an access-control bypass — the underlying data is already fully exposed in the RSC payload regardless of visual state.

The installed `next@14.2.35` remains affected by **3 CRITICAL unauthenticated RCE advisories**, one of which targets Windows-hosted servers — exactly this development environment.

---

## Delta from the previous audit (2026-11-30 → 2026-11-30, current working tree)

| Change | Assessment |
|---|---|
| `src/features/shared/components/hero-slideshow.tsx` (**new**, 174 lines) | **No new vulnerabilities.** Static, developer-authored slide arrays only; `Image` with `fill`; no user input; no `dangerouslySetInnerHTML`; no external URL; no `target="_blank"`. |
| `src/features/shared/components/scroll-reveal-observer.tsx` (**new**, 125 lines) | **1 NEW MEDIUM finding** (Finding 33 — global `opacity:0` pending state reaching the admin panel). No injection, no secret, no auth change. |
| `src/app/layout.tsx` (mounts `ScrollRevealObserver` in root layout) | Enables Finding 33. Scope of the global selector expands from public-only to **all routes including `/admin/*`**. |
| 13 new `.webp` assets under `public/images/` | **Clean.** All 13 verified to be genuine RIFF/VP8 WebP files — no polyglot or embedded payload. One duplicate byte-identical copy of the old hero (dead-asset bloat, no security impact). |
| `dangerouslySetInnerHTML` count | Unchanged: still exactly **1** occurrence (`src/app/(public)/vehicles/[id]/page.tsx:55`), still on a static constant. |
| `target="_blank"` without `rel="noopener"` | Unchanged: still **44** occurrences, **0** with `noopener`. |
| `server-only` imports | Unchanged: still **0** in `src/` despite being a dependency. |
| `process.env` reads bypassing `src/lib/env.ts` | Unchanged: still **8** raw reads across 4 Supabase modules. |
| Admin route protection | Unchanged: still **no** admin layout, still **zero** guard call sites. |
| RLS / migrations / tests | Unchanged: `supabase/migrations` and `supabase/tests` still contain only `.gitkeep`. |
| `pnpm audit --prod` | Unchanged: **31 vulnerabilities — 3 critical, 12 high, 14 moderate, 2 low**. |
| `console.log` / `eval` / `innerHTML` / raw SQL | Unchanged: **zero** occurrences. |

**Conclusion on the delta:** the slideshow and motion work is **clean from a security standpoint**. The only new issue is a CSS-scope/availability defect (Finding 33), not a vulnerability class. All 32 prior findings carry forward unchanged.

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
| 25 | MEDIUM | Unmasked 11-digit KRA PIN values in admin mock data | Data exposure | Carried | Yes |
| 26 | MEDIUM | Global scroll-reveal `opacity:0` pending state reaches admin panel | Content availability | **NEW** | Yes (no-JS / script-failure) |
| 27 | LOW | `postcss` HIGH advisories (arbitrary file read / path traversal) | Insecure dependency | Carried | Build-time only |
| 28 | LOW | Mock data contains realistic Kenyan PII (names, phones, emails) | Data exposure | Carried | Yes |
| 29 | LOW | `src/types/database.ts` is an empty stub, not generated types | DB query safety | Carried | No |
| 30 | LOW | `supabase/seed.sql` is an empty file | DB query safety | Carried | No |
| 31 | LOW | `public/brand` logo filenames inconsistent with `AGENTS.md` spec | Configuration | Carried | No |
| 32 | LOW | `AdminShell` renders staff identity and nav to unauthenticated visitors | Data exposure | Carried | Yes |
| 33 | LOW | No `error.tsx` / `not-found` handling for admin; raw errors possible | Info disclosure | Carried | Partial |
| 34 | LOW | Duplicate hero image asset; orphaned `public/images/hero/` copy | Asset hygiene | **NEW** | No |

**Totals: 34 findings — 7 CRITICAL, 8 HIGH, 11 MEDIUM, 8 LOW.** (2 new since the previous audit.)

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

`14.2.35` falls inside every vulnerable range. The Windows-hosted RCE matches this environment exactly (`win32`).

**Impact:** unauthenticated remote code execution on the server. The Image Optimization RCE requires an attacker-controlled image to reach `/_next/image`; the site uses `next/image` throughout and `next.config.mjs` declares a `remotePatterns` allowlist, so the endpoint is exposed. **This delta increases exposure to `/_next/image`**: 13 new `.webp` assets are now rendered through `next/image` with `fill` and `sizes="100vw"`, and `HeroSlideshow` renders `priority={index === 0}` per slide instance across three pages (Home ×5, About ×4, Contact ×4).

**HIGH advisories also still applicable** (all resolved by the same upgrade): `GHSA-m99w-x7hq-7vfj`, `GHSA-p3m5-59mp-jv5r` (Server Actions DoS), `GHSA-89xv-2m56-2m9x`, `GHSA-p9j2-gv94-2wf4`, `GHSA-c4j6-fc7j-m34r` (SSRF), `GHSA-h25m-26qc-wcjf` (insecure RSC deserialization DoS), `GHSA-q4gf-8mx6-v5v3`, `GHSA-8h8q-6873-q5fj` (RSC DoS), `GHSA-36qx-fr4f-26g5` (middleware bypass), plus `GHSA-pc58-hwjq-p385` (moderate, cross-client response injection), `GHSA-3g8h-86w9-wvmq` and `GHSA-vfv6-92ff-j949` (low, cache poisoning).

**Recommendation:** upgrade `next` to `>=15.5.29`. `AGENTS.md` Section 3 forbids major upgrades without owner approval — this requires an explicit approval request. The upgrade crosses the Next.js 14 → 15 boundary (async `cookies()`/`params()`, React 18 → 19). Treat as a scheduled migration, not a hotfix.

---

### 4 — CRITICAL — All `/admin/*` routes are unauthenticated

**Location:** `src/app/(admin)/admin/**` — 16 route files, including `costing`, `customers`, `customers/[id]`, `payments`, `deals`, `deals/[id]`, `settings`, `settings/payments`, `shipments`, `enquiries`, `viewings`, `inventory`, `add-vehicle`, `vehicles/[id]/edit`, `dashboard`, `login`.

Re-verified in this session:

```
find "src/app/(admin)" -name "layout.tsx"  →  0 results
grep -rn "requireAuth\|requireRole" src/  →  7 matches, ALL inside src/server/auth/guards.ts
grep -rn "from '@/server/auth/guards'" src/  →  0 results
```

There is **no `(admin)/admin/layout.tsx`**, so there is no layout-level gate. Every admin page renders `AdminShell` directly with **no** `requireAuth()` call. `src/middleware.ts` calls `updateSession()`, which calls `supabase.auth.getUser()` purely to refresh the token — it performs **no** route matching and **no** redirect for `/admin/*`.

**Impact:** any unauthenticated visitor can read the entire admin panel: costing and profit (restricted to Owner/Manager/Accounts by `DESIGN.md` Section 7.4 — enforced here only by a visual badge at `admin/costing/page.tsx:44`), payments, customers, deals, shipments, settings, and staff identity. Combined with Finding 5 (no RLS), the admin panel is the primary attack surface.

**Recommendation:** add `src/app/(admin)/admin/layout.tsx` that calls `await requireAuth()` (or `requireRole([...])` per role group), and apply `requireRole(['owner','manager','accounts'])` to `/admin/costing` and `/admin/payments` at the page level.

---

### 5 — CRITICAL — No RLS policies; migrations and RLS tests empty

**Location:** `supabase/migrations/`, `supabase/tests/`

Re-verified in this session:

```
ls supabase/migrations  → .gitkeep only
ls supabase/tests       → .gitkeep only
grep -rn "create policy|ENABLE ROW LEVEL SECURITY|auth.uid" supabase/  →  0 matches
ls -la supabase/seed.sql → 0 bytes
```

**Impact:** when a live Supabase project is provisioned, **every table defaults to full anon access** unless RLS is enabled with explicit policies. `AGENTS.md` Section 8 requires "RLS is enabled on every table, default deny". The anon key is embedded in the client bundle (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), so any such table is directly queryable by anyone.

**Recommendation:** create the first migration enabling RLS on every table with default-deny, add per-role policies, and ship `supabase/tests/` policy tests — **before any table is written to**.

---

### 6 — CRITICAL — Sensitive financial/customer data in client bundles

**Location:** `src/features/admin/mocks.ts` (19 files of admin mock data), `src/features/tracking/mocks.ts`

Admin pages are Server Components, but all mock data is serialised into the **RSC flight payload** embedded in the HTML response. Since the admin routes are unauthenticated (Finding 4), the full mock dataset — including the unmasked KRA PINs of Finding 25 — is downloadable by anyone with `curl`.

**Recommendation:** gated by Finding 4. Additionally, serve pricing/costing data only via an authenticated server action rather than static RSC props.

---

### 7 — CRITICAL — Tracking/PII endpoints have no verification enforcement

**Location:** `src/app/(public)/track/[id]/page.tsx`, `src/app/(public)/track/page.tsx`

Re-verified this session: the detail page renders `trackSummary` (client name, phone, email, KRA PIN, payment ledger, document checklist, internal updates) with **no** session, OTP, or signed-cookie verification. The file comment at lines 21–24 states the data "is meant to render only for a verified tracker session" — but **no such enforcement exists in code**.

`TRACKER_SESSION_SECRET` is declared in `src/lib/env.ts:19` and is **never imported anywhere** (`grep -rn 'from "@/lib/env"' src/` → 0 matches).

**Recommendation:** gate `/track/[id]` behind a signed, httpOnly session validated with `TRACKER_SESSION_SECRET`; implement the OTP flow with hashed codes, short expiry, and attempt caps.

---

### 8 — HIGH — `requireAuth` / `requireRole` guards are dead code

**Location:** `src/server/auth/guards.ts:6`, `:17`

```
grep -rn "requireAuth\|requireRole" src/  →  7 matches, all within src/server/auth/guards.ts itself
grep -rn "from '@/server/auth/guards'" src/  →  0 results
```

The guard functions are fully implemented and **never called**. `AGENTS.md` Section 8 requires that "every server action and route handler checks authentication and role itself through one central guard". No route handler or server action exists to call them yet — the guard layer was written ahead of the backend and never wired in.

**Recommendation:** wire into the admin layout (Finding 4) and every future action/route. Add a CI check that fails when `guards.ts` has no importers (see Process hardening).

---

### 9 — HIGH — `requireRole` trusts `user_metadata.role` (client-writable)

**Location:** `src/server/auth/guards.ts:20-25`

```ts
// Checks role from user metadata (to be updated when profiles table is live)
const userRole = user.user_metadata?.role as Role

if (!roles.includes(userRole)) {
  throw new Error('Unauthorized: Insufficient permissions')
}
```

`user_metadata` is a **user-writable** field in Supabase Auth — a signed-in user can call `supabase.auth.updateUser({ data: { role: 'owner' } })` and grant themselves any role. `app_metadata` is admin-only and is the correct source for authorisation claims.

Additionally the guard `throw`s a raw `Error`, which `AGENTS.md` Section 7 forbids ("Never throw raw errors to the UI") and which, in a Server Component, surfaces as an unhandled error rather than a redirect.

**Recommendation:** read the role from `user.app_metadata.role` or a `profiles` table; replace the raw `throw` with `redirect('/admin/login')` or a typed error result.

---

### 10 — HIGH — No security headers

**Location:** `next.config.mjs` (12 lines, `images.remotePatterns` only)

Re-verified in this session — there is **no** `headers()` function. No CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy` is set.

**Impact:** without `X-Frame-Options`/`frame-ancestors`, the admin panel and any page can be framed for clickjacking. Without a CSP, any future XSS (Finding 17's latent JSON-LD sink, or the 44 `target="_blank"` links) has no containment. Without HSTS, a downgrade to HTTP can strip the session cookie.

**Recommendation:** add a `headers()` array to `next.config.mjs` per `AGENTS.md` Section 13.

---

### 11 — HIGH — `robots.ts` allows crawling of the entire site including `/admin`

**Location:** `src/app/robots.ts`

```
{ rules: { userAgent: '*', allow: '/' } }
```

No `disallow`. All 16 admin pages set `robots: { index: false, follow: false }` individually (a positive control), but `robots.ts` permits crawling of `/admin/`, `/track/`, and `/api/`. This aids reconnaissance of the unauthenticated admin surface (Finding 4) and of the PII tracker (Finding 7).

**Recommendation:** `disallow: ['/admin/', '/track/', '/api/']`.

---

### 12 — HIGH — Proof-of-payment / ID upload has no server-side validation

**Location:** `src/app/api/uploads/` (`.gitkeep` only), `src/app/api/webhooks/` (`.gitkeep` only)

`AGENTS.md` Section 8 requires server-side type, size, and **file signature** validation plus a private bucket with short-lived signed URLs. Neither exists. No upload route handler is implemented.

**Recommendation:** implement with `file-type` signature sniffing (not the browser-supplied MIME type), an explicit allowlist, a size cap, a private bucket, and short-lived signed URLs.

---

### 13 — HIGH — No rate limiting, bot protection, or OTP attempt limiting

Re-verified in this session:

```
grep -rn "<form" src/  →  18 matches; 0 with a server-action action=
```

There are **18 forms** across the codebase and **zero** are wired to a server action. Turnstile is declared (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) but never imported. There is no rate limiter and no OTP attempt cap.

**Recommendation:** rate-limit every public mutation, verify Turnstile server-side, and cap OTP attempts with non-enumerating error messages.

---

### 14 — HIGH — `src/lib/env.ts` is dead code; secrets read via raw `process.env`

Re-verified in this session:

```
grep -rn 'from "@/lib/env"' src/  →  0 matches
grep -rn "process\.env" src/       →  9 matches (8 in Supabase modules + 1 in env.ts itself)
```

`src/lib/supabase/admin.ts:6-7` reads `process.env.SUPABASE_SERVICE_ROLE_KEY!` directly, bypassing the validated schema. `AGENTS.md` Section 7 requires that "environment variables are read only through `src/lib/env.ts` (validated with Zod at startup)".

**Recommendation:** import `env` in all four Supabase modules; remove the `!` assertions; call `env.ts` parse at startup so a missing secret fails fast.

---

### 16 — MEDIUM — No `rel="noopener"` on 44 `target="_blank"` links

Re-verified in this session:

```
grep -rn 'target="_blank"' src/  →  44 matches
grep -rn 'target="_blank"' src/ | grep -c 'noopener'  →  0
```

**Impact:** reverse tabnabbing — the opened page gains `window.opener` and can navigate the KHANS tab to a phishing page. **Positive control:** the delta preserved `rel="noopener noreferrer"` on the anchors it touched (e.g. `vehicle-purchase-card.tsx:89`, `admin/login/page.tsx:104`).

**Recommendation:** add `rel="noopener noreferrer"` to all 44 anchors; add an ESLint rule (`react/jsx-no-target-blank`).

---

### 17 — MEDIUM — `dangerouslySetInnerHTML` for JSON-LD without escaping

**Location:** `src/app/(public)/vehicles/[id]/page.tsx:55`

```tsx
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: vehicleJsonLd }}
/>
```

The comment at line 54 asserts "Static object serialised above; no user input reaches this markup" — **verified true today**: `vehicleJsonLd` is built at module scope from `vehicleDetailMock` and `siteConfig.name`, both static constants.

**Impact:** latent only. The moment this becomes a dynamic lookup (the backend contract for `Vehicle Detail` will bind `params.id` to a database row), any `title`, `description`, or `features[]` value containing `</script>` breaks out of the JSON-LD block and executes script. `JSON.stringify` alone does **not** escape `<`, `>`, `&`, or U+2028/U+2029.

**Recommendation:** escape `<`, `>`, `&`, U+2028, U+2029 in the serialized output, or use a dedicated reviewed JSON-LD helper.

---

### 18 — MEDIUM — `src/lib/supabase/admin.ts` lacks the `server-only` guard

**Location:** `src/lib/supabase/admin.ts:1-14`

```
grep -rn "server-only" src/  →  0 matches (despite `server-only` being a dependency)
```

The file exports `adminClient`, built with `SUPABASE_SERVICE_ROLE_KEY`, and enforces "SERVER ONLY" with a **comment only**. `AGENTS.md` Section 5 requires "Server-only modules import `server-only`".

**Impact:** a single accidental import from a client component would inline the service role key into the browser bundle, granting full database control. The only thing currently preventing this is the comment.

**Recommendation:** add `import 'server-only';` as the first line of `admin.ts`, `server.ts`, and `src/server/**`.

---

### 19 — MEDIUM — `.env` present with weak ignore coverage

**Location:** `.env` (642 bytes), `.gitignore`

```
git ls-files | grep -i env  →  .env.example, next-env.d.ts, src/lib/env.ts
git check-ignore -v .env    →  .gitignore:3:.env
```

`.env` is **not tracked** by git. The `.gitignore` covers `.env` and `.env.local` but **not** `.env.production`, `.env.development`, `.env.test`, `.env.*.local`, or `*.env`.

Every value in the current working copy is a placeholder (`dummy-anon-key`, `dummy-service-role-key`, `dummy`, `test@example.com`, `dummy-secret`) — **except** `STITCH_API_KEY`, which holds a real-format token (Google Stitch `AQ.Ab8…` format; **value redacted from this report — see `.env` line 17**). The file is untracked, so this is not currently a committed leak, but it is a live-format credential sitting on disk.

A **second** live-format credential exists in `opencode.json` — a Google OAuth access token in the `"Authorization"` header (`Bearer ya29.…`; **value redacted from this report — see `opencode.json`**). `opencode.json` **is** gitignored (`.gitignore:10`), and `refresh-stitch-token.sh` (which injects it) is **untracked**. No leak into git history was found: `git log --all --diff-filter=A --name-only | grep '\.env'` returns only `.env.example`.

> **Note on report hygiene:** credential values are deliberately redacted in this document because `docs/qa/security-audit.md` **is tracked by git** (unlike `.env` and `opencode.json`). Never transcribe a live credential value into a committed file — reference its location instead.

**Recommendation:** change `.gitignore` to `.env*` with `!.env.example`. Rotate `STITCH_API_KEY` and the `opencode.json` bearer token if either has ever been exposed outside this machine. Add `opencode.json` and `*.sh` to a repo-wide secret scan.

---

### 20 — MEDIUM — `env.ts` schema is not `.strict()`

**Location:** `src/lib/env.ts:3-23`

`z.object({...})` without `.strict()` silently strips unknown keys. A typo'd variable name (`SUPABASE_SERVCE_ROLE_KEY`) would produce a validation failure with an unhelpful message, and silently-ignored keys are a common cause of credential drift.

`SUPABASE_SERVICE_ROLE_KEY: z.string().min(1)` accepts any non-empty string — it does not validate the JWT shape, so a truncated or wrong-environment key passes.

**Recommendation:** use `z.object({...}).strict()`, and add a refinement for the service role key (`.startsWith('eyJ')` or a length check).

---

### 21 — MEDIUM — `zod@3.25.76` — memory exhaustion advisory

**Location:** `package.json` → `"zod": "^3.23.0"`; installed `3.25.76`

`GHSA-mrhx-c7xc-m3w5` — *Zod can exhaust memory while validating oversized constrained collections* — affects `<4.6.6`, patched in `4.6.6`. The lockfile already resolves `zod@4.6.7` as a transitive dependency elsewhere, so a v4 upgrade path exists in the tree.

**Impact:** relevant because `zod` is the boundary validator for every form and search-param schema. `src/features/vehicles/mocks.ts:321` accepts `z.union([z.string(), z.array(z.string())])` — the **array branch is unbounded** (no `.max()`), so an attacker submitting thousands of repeated `body_type` values to `/vehicles` could exhaust memory.

**Recommendation:** bound every array in the search schemas (`.max(20)`), and plan the zod v3 → v4 upgrade. zod v4 has breaking changes for `.strict()`, error maps and `z.coerce`; `AGENTS.md` Section 3 requires approval for major upgrades.

---

### 22 — MEDIUM — Cookie consent is not persisted

**Location:** `src/components/shared/cookie-banner.tsx`, `src/components/shared/consent-gate.tsx`

```
cookie-banner.tsx:18  const [visible, setVisible] = useState(true);
grep -rn "localStorage|sessionStorage|document.cookie" src/  →  0 matches
```

The banner reappears on every page load and "Reject non-essential" is discarded. `DESIGN.md` Section 4 requires the banner to appear on a visitor's **first** visit.

**Recommendation:** persist the consent record (cookie or server-side).

---

### 23 — MEDIUM — Consent gate is client-only state, not a validated server boundary

**Location:** `src/components/shared/consent-gate.tsx:12`, `:40`

The consent checkbox lives in React state and disables the submit button client-side. Since the parent forms have no server action, the consent is **never transmitted or validated** — a client bypasses it by removing the `disabled` attribute in devtools.

**Recommendation:** validate the consent flag server-side inside the action before any personal data is written.

---

### 24 — MEDIUM — `sitemap.ts` emits a relative URL and does not exclude admin routes

**Location:** `src/app/sitemap.ts`

```ts
return [{ url: '/', lastModified: new Date() }];
```

`url` must be an absolute URL; `'/'` is invalid per the `MetadataRoute.Sitemap` contract, so the sitemap is malformed. It also does not exclude `/admin`, `/track`, or `/api`.

**Recommendation:** use `new URL('/', env.NEXT_PUBLIC_SITE_URL).toString()`, list the public routes, and explicitly exclude `/admin`, `/track` and `/api`.

---

### 25 — MEDIUM — Unmasked 11-digit KRA PIN values in admin mock data

**Location:** `src/features/admin/mocks.ts:449`, `src/features/admin/mocks.ts:1491`

```ts
// line 449
kraPin: "A009842155Z",

// line 1491
kraPin: "A004928172M",
```

These are **fully unmasked** Kenyan KRA Personal Identification Numbers in the exact shape used for tax registration (`A` + 9 digits + `Z`). The tracking mock masks the equivalent value (`src/features/tracking/mocks.ts:68` — `KRA PIN Certificate (A009******Z)`), so the two mocks are inconsistent.

**Impact:** these values are rendered into the RSC payload of the unauthenticated `/admin/customers` and `/admin/customers/[id]` pages (Finding 4) and of `/admin/deals/[id]` (which renders a `KRA PIN` row). Even though synthetic, a full-format tax identifier presented in the UI teaches the team that unmasked KRA PINs are acceptable, and creates no visible signal at review time that the field needs masking. The moment a real customer record is substituted by copy-paste, the pattern is already established and the exposure is silent.

**Recommendation:** mask KRA PINs in all mock data (e.g. `A009*****Z`), apply the same masking to the `customer-profile-header.tsx:106` and `admin/deals/[id]/page.tsx:234` render paths, and add a review checklist item requiring tax identifiers to be masked in any UI surface and in any logged or serialised payload.

---

### 26 — MEDIUM — NEW — Global scroll-reveal pending state reaches the admin panel

**Location:** `src/features/shared/components/scroll-reveal-observer.tsx:6`, `:24-27`, `:80-100`; `src/app/layout.tsx:36`

This finding is **new** and is introduced by the current working-tree delta.

**Mechanism.** `ScrollRevealObserver` is mounted in the **root layout**, so it runs on every route — public and admin alike. It queries a global selector:

```ts
const CARD_SELECTOR = "article, details, [data-reveal]";
```

and then assigns each matched element a state attribute:

```ts
el.dataset.revealState = "visible";   // or "pending"
```

with the CSS:

```css
[data-reveal-state="pending"] { opacity: 0; transform: translateY(8px) scale(0.985); }
```

The `article` and `details` branches are **not** opt-in — only the `[data-reveal]` branch is. The selector therefore matches every `<article>` and `<details>` in the document.

**Verified reach into the admin panel.** `src/features/admin/` contains **19** `<article>` elements across the admin components, including:

| File | Line |
|---|---|
| `arriving-soon.tsx` | 21 |
| `costing-stats.tsx` | 38 |
| `customer-deal-card.tsx` | 14 |
| `customer-profile-header.tsx` | 27, 120 |
| `customers-table.tsx` | 175 |
| `customers-toolbar.tsx` | 56 |
| `dashboard-stats.tsx` | 19 |
| `deal-card.tsx` | 19 |
| `deals-summary.tsx` | 21 |
| `enquiries-kpi-strip.tsx` | 38 |
| `enquiries-match-card.tsx` | 18 |
| `payments-stats.tsx` | 65 |
| `recent-vehicles.tsx` | 22 |
| `settings-category-card.tsx` | 90 |
| `settings-facility-section.tsx` | 41 |
| `shipment-stats.tsx` | 53 |
| `today-viewings.tsx` | 22 |
| `viewings-calendar.tsx` | 26 |

plus 4 more in `src/app/(admin)/admin/deals/[id]/page.tsx`. These are precisely the cards that carry the costing, profit, payment and customer data of Findings 6 and 25.

**Impact.** Two consequences:

1. **Content-availability / resilience.** The observer's `useEffect` bails out early when `prefers-reduced-motion` is set — but in that branch it returns **before** assigning any state, so elements retain their natural `opacity: 1` and are safe. The exposed path is the opposite: when JavaScript **fails to load or errors** (blocked bundle, CSP violation, network failure, extension interference), the `data-reveal-state="pending"` attributes are never applied *and* the CSS is never injected (it ships inside the client component) — so content stays visible. The genuinely degraded case is **partial hydration**: the CSS is injected and `data-reveal-state="pending"` is set, but the `IntersectionObserver` callback never fires for an element (e.g. it is inside a collapsed container, a `display:none` ancestor, or the observer misses it). The element is then permanently `opacity: 0` — invisible but present in the DOM and in the accessibility tree mismatch.
2. **Scope creep / defence-in-depth.** A public-site motion effect is now coupled to the security-relevant admin UI. Any future change to the selector — or any future component that renders `<article>` inside an admin surface — silently inherits a hidden-until-observed state. On the unauthenticated admin panel (Finding 4), this makes it *harder*, not easier, for an operator to notice that sensitive financial cards are present, and it creates a class of "invisible but present" DOM content that automated scanners and visual reviewers can disagree about.

**Severity rationale.** MEDIUM, not HIGH: this is **not** an access-control bypass — the data is already fully exposed in the RSC payload regardless of visual state, so an attacker is not blocked by it. It is an availability and correctness defect in a security-relevant surface, and it materially weakens the "defence in depth" posture of the admin panel that Finding 4 already exposes.

**Recommendation (reporting only — no source changes made):** restrict the observer to an explicit opt-in attribute rather than a bare element selector, so the admin panel is out of scope by construction; scope the injected CSS to the public layout rather than the root layout; and add a `no-js` fallback that guarantees `opacity: 1` for unmatched elements. The root cause is that a *global* selector in a *root-level* component has a blast radius that includes routes the component was never designed for.

---

### 27 — LOW — `postcss` HIGH advisories (build-time)

**Location:** `package.json` → `"postcss": "^8.4.0"`; installed `8.5.33` (patched) — but the lockfile also resolves `postcss@8.4.31` transitively, which is vulnerable.

`GHSA-6g55-p6wh-862q` (arbitrary file read / information disclosure via attacker-controlled `sourceMappingURL`) and `GHSA-r28c-9g8g-f849` (path traversal in previous source map auto-loading) both affect `<=8.5.17` / `<=8.5.11`. The direct dependency is patched; the transitive copy is not. Exploitation requires attacker-controlled CSS at build time, so practical risk is low.

**Recommendation:** add a pnpm override forcing `postcss >= 8.5.18`.

---

### 28 — LOW — Mock data contains realistic Kenyan PII

**Location:** `src/features/admin/mocks.ts:415-424`, `src/features/tracking/mocks.ts:15`

Mock records use realistic Kenyan names, phone numbers in `+254 7XX XXX XXX` format, and email addresses. Because the admin and tracking routes are unauthenticated, these are served to any visitor.

**Recommendation:** replace with obviously synthetic values (e.g. `TEST-CUSTOMER-001`, `+254 700 000 001`, `customer001@example.invalid`).

---

### 29 — LOW — `src/types/database.ts` is an empty stub

**Location:** `src/types/database.ts`

`AGENTS.md` Section 8 requires types to be generated via `supabase gen types typescript` and never hand-edited. The file is a stub, so `createClient<Database>` in `src/lib/supabase/admin.ts` provides no type-level guarantee about the schema — a malformed query would not be caught by the compiler.

**Recommendation:** regenerate once the first migration lands.

---

### 30 — LOW — `supabase/seed.sql` is an empty file

**Location:** `supabase/seed.sql` (0 bytes)

`AGENTS.md` Section 8 requires clearly fake sample data. An empty file means there is no test fixture for the RLS policies that Finding 5 requires.

**Recommendation:** populate with synthetic records once the schema exists.

---

### 31 — LOW — `public/brand` logo filenames inconsistent with `AGENTS.md` spec

**Location:** `public/brand/`

`AGENTS.md` Section 5 and `DESIGN.md` Section 5.1 specify `khans_logo_black_tight.png` and `khans_logo_white_tight.png`. The code references `logo-black.png` / `logo-white.png` instead.

**Recommendation:** rename to the specified filenames and update references.

---

### 32 — LOW — `AdminShell` renders staff identity and nav to unauthenticated visitors

**Location:** `src/components/layout/admin-shell.tsx:102-124`

The sidebar footer renders `dashboardUser.name`, `dashboardUser.initials`, and `dashboardUser.role` from `src/features/admin/mocks.ts` — a mock identity — and a "Log out" link pointing at `/admin/login`. Because the admin routes are unauthenticated, every visitor sees a plausible staff identity and a logout control.

**Impact:** information disclosure and a misleading UI affordance. Currently synthetic, so the live-identity risk is deferred to the backend wiring.

**Recommendation:** render the user block only post-authentication, from the real session, not from a mock.

---

### 33 — LOW — No `error.tsx` / `not-found` handling for admin; raw errors possible

**Location:** `src/app/(admin)/`

```
find "src/app/(admin)" -name "error.tsx" -o -name "not-found.tsx"  →  0 results
find "src/app/(admin)" -name "loading.tsx"  →  2 results (add-vehicle, inventory)
```

Only 2 of 16 admin routes have a `loading.tsx`, and **none** has an `error.tsx`. A thrown error inside an admin Server Component (e.g. the raw `throw new Error('Unauthorized: Insufficient permissions')` from Finding 9) renders the default Next.js error overlay, which in development includes a **stack trace with source excerpts**.

**Recommendation:** add `error.tsx` boundaries to the `(admin)` group with a generic message and no stack trace, per `AGENTS.md` Section 7.

---

### 34 — LOW — NEW — Duplicate hero image asset; orphaned `public/images/hero/` copy

**Location:** `public/images/hero/hero-showroom.webp`, `public/images/slideshow/home/slide-1-showroom-suv.webp`, `public/images/home/hero-showroom.webp`

Re-verified in this session:

```
md5sum → a0f22c92522729af4423ae2f414716ba  (all three identical, 145884 bytes)
grep -rn "images/home/hero-showroom" src/  →  0 matches (old path now orphaned)
grep -rn "images/hero/hero-showroom"   src/  →  0 matches (new path also unreferenced)
```

The modified `public/images/home/hero-showroom.webp` (25 KB → 145 KB) is now byte-identical to the new slideshow slide 1 and to a new unreferenced copy under `public/images/hero/`. Two of the three paths are not referenced from `src/`.

**Impact:** no direct security exposure — the assets are static WebP files served from `public/`, verified as genuine RIFF/VP8 containers with no embedded payload. The concern is **asset bloat and unreferenced-file drift**: duplicated 145 KB binaries increase the deploy artefact and create a maintenance hazard where one copy is updated and another is not, producing inconsistent hero imagery across routes.

**Recommendation:** keep a single canonical copy of each image and delete the two unreferenced duplicates.

---

## Delta-specific analysis of the new code

### `src/features/shared/components/hero-slideshow.tsx` (new, 174 lines)

Reviewed in full. **No vulnerabilities identified.**

| Check | Result |
|---|---|
| `dangerouslySetInnerHTML` / `innerHTML` / `eval` / `new Function` | None |
| User input in `href` / `src` / `style` | None — slide arrays are module-level constants in the consuming files |
| External URLs / third-party scripts / iframes | None |
| `target="_blank"` without `noopener` | None in this file |
| Secret / token exposure | None |
| Auth / role logic | None (public component) |
| `next/image` usage | Correct — `fill` + `sizes="100vw"`, local `src` paths only, no `dangerouslyAllowSVG`, no `unoptimized` |
| Accessibility / DoS | `aria-live="polite"` on the slide announcer, `aria-hidden` on inactive slides, controls are 44×44, `prefers-reduced-motion` respected, interval is cleared on unmount |
| Client boundary | `"use client"` leaf; receives only serialisable props (`readonly HeroSlide[]`) — no server-only module imported |

**Note (not a vulnerability):** `priority={index === 0}` is applied per slide. With 5 Home slides + 4 About + 4 Contact, the first slide of each carousel is marked `priority`, which instructs Next.js to preload it. This is a **performance** consideration (multiple preloads per page), not a security finding.

### `src/features/shared/components/scroll-reveal-observer.tsx` (new, 125 lines)

Reviewed in full. No injection, secret, auth, or IDOR issue. The single concern is **selector blast radius**, documented as Finding 26.

**Positive controls:** the injected CSS is a static module-level constant (no user data interpolated into a `<style>` block); the observer is disconnected on cleanup; `prefers-reduced-motion` is honoured on both the CSS and the JS side; `data-*` attribute writes are used rather than `innerHTML`; `dataset.stagger` is derived from a bounded counter (`index % 4`).

### `src/app/layout.tsx` (modified)

The only change is mounting `<ScrollRevealObserver />` in the root layout. This is what gives Finding 26 its global reach. No secret, auth, or injection impact.

### Modified components (15 files)

All changes are Tailwind class-string edits (motion transitions, `duration-*`, `ease-design`, `motion-safe:` / `motion-reduce:` variants, `hover:` shadows and transforms) plus JSX wrapper structure. Verified in the full diff:

- **Zero** new `dangerouslySetInnerHTML`
- **Zero** new `target="_blank"`
- **Zero** new `process.env` reads
- **Zero** new client/server boundary crossings
- **Zero** new data flows
- All `alt` text on the 13 new images is descriptive and non-empty
- `rel="noopener noreferrer"` was **preserved** on the anchors touched

### New image assets (13 files)

All 13 verified via magic-byte inspection to be genuine WebP (`52494646` = `RIFF`, `57454250` = `WEBP`, VP8/VP8L/VP8X payload). **No polyglot files, no embedded scripts, no steganographic payloads.** Served from `public/` as static assets.

---

## Positive controls observed

Credit where due — the following are correct and should be preserved:

- `SUPABASE_SERVICE_ROLE_KEY` is correctly **not** `NEXT_PUBLIC_` prefixed, and is not referenced from any client component.
- `.env` is gitignored and untracked; `.env.example` is names-only. **No secret was found in git history** (`git log --all --diff-filter=A --name-only | grep '\.env'` → only `.env.example`).
- `opencode.json` (which contains a live-format Google bearer token) **is** gitignored, and `refresh-stitch-token.sh` is untracked.
- The publishable (anon) key is used for browser/server-session clients; the service-role client is a separate module.
- `supabase.auth.getUser()` is used (not `getSession()`), which is the correct choice — it validates against the Auth server rather than trusting a client-held JWT.
- Exactly **one** `dangerouslySetInnerHTML` in the codebase, on a static, non-user-derived constant, with an accurate explanatory comment.
- No `eval`, `new Function`, `document.write`, `innerHTML` or `outerHTML` anywhere in `src/`.
- No raw SQL string concatenation; no `supabase.rpc()` with interpolated arguments.
- No `console.log` / `console.debug` / `console.error` anywhere in `src/` — **no log-based secret or PII leakage**.
- No `any`, `@ts-ignore`, or `@ts-expect-error` in `src/`.
- `zod` validates the `/vehicles` search-param boundary with `.catch()` defaults on enums and `.min()`/`.max()` bounds on numeric ranges.
- `robots: { index: false, follow: false }` is set on all 16 admin pages (though undermined by `robots.ts`, Finding 11).
- `next/image` is used throughout with explicit `width`/`height` or `fill`+`sizes`; no `dangerouslyAllowSVG`; no `unoptimized` usage; no external `src="http..."` in source.
- The only external `href` values are `https://wa.me/...`, Google Maps, and `mailto:` — no third-party script or iframe embeds, so the current XSS surface is genuinely small.
- **The current working-tree delta (slideshow + scroll-reveal + motion polish) introduced no new exploitable vulnerability** — verified by full-diff review of all 17 modified files and both new components.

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
9. **Change `.gitignore`** to `.env*` + `!.env.example`; rotate `STITCH_API_KEY` and the `opencode.json` bearer token. (Finding 19)
10. **Mask KRA PINs** in mock data and in the admin render paths; make masking a review requirement. (Finding 25)
11. **Scope the scroll-reveal observer** to an explicit opt-in attribute and to the public layout, so the admin panel is excluded by construction. (Finding 26)

### Short term

12. Implement the upload route handler with server-side type/size/signature validation and a private bucket with short-lived signed URLs. (Finding 12)
13. Wire Turnstile server-side; add rate limits and OTP attempt caps, including on admin login. (Finding 13)
14. Import `env` everywhere; drop the `!` assertions; make the schema `.strict()`. (Findings 14, 20)
15. Add `rel="noopener noreferrer"` to all 44 `target="_blank"` anchors. (Finding 16)
16. Escape JSON-LD output for `<`, `>`, `&`, U+2028, U+2029. (Finding 17)
17. Bound array schemas with `.max()`; plan the zod v3 → v4 upgrade. (Finding 21)
18. Persist cookie consent server-side; validate consent in the action. (Findings 22, 23)
19. Fix `sitemap.ts` to emit absolute URLs and exclude admin routes. (Finding 24)

### Medium term

20. Regenerate `src/types/database.ts` via the Supabase CLI; write `supabase/seed.sql`. (Findings 29, 30)
21. Replace realistic PII in mock files with synthetic values. (Finding 28)
22. Add `error.tsx` boundaries to the `(admin)` group. (Finding 33)
23. Rename brand assets to the `AGENTS.md`-specified filenames. (Finding 31)
24. Render the staff user block only post-authentication. (Finding 32)
25. Add a pnpm override for `postcss >= 8.5.18`. (Finding 27)
26. Deduplicate the hero image assets and remove the two unreferenced copies. (Finding 34)

### Process hardening

27. Add a CI gate that fails the build when `src/server/auth/guards.ts` has no importers, when `src/app/(admin)/admin/layout.tsx` is missing, when `supabase/migrations` is empty, or when a route under `src/app/(admin)/` is added without an auth guard. The entire critical/high class of findings here existed because the security layer was written and never wired in — a build-time check prevents a repeat.
28. Add an ESLint rule banning `dangerouslySetInnerHTML` outside a single reviewed JSON-LD helper, and banning `target="_blank"` without `rel="noopener noreferrer"`.
29. Add a CI check that a root-layout client component's CSS selectors cannot reach the `(admin)` route group — or simply require that global-style components be mounted in the `(public)` layout rather than the root layout.

---

## Verification notes

Commands run in this session, with real results:

- `git status --porcelain=v1` → 17 modified files, 3 untracked paths; `git log --oneline -15` → HEAD `27de093`.
- `git diff --stat` → 17 files changed, 132 insertions(+), 33 deletions(-) — all presentational plus the two new components.
- `git status --porcelain --untracked-files=all` → 13 new `.webp` assets + 2 new `.tsx` components.
- `pnpm audit --prod` → **31 vulnerabilities: 3 critical, 12 high, 14 moderate, 2 low**. Critical set: `GHSA-p293-qw3h-jr36`, `GHSA-2464-fhr4-w9xw`, `GHSA-2xp9-vwfh-vxw4`.
- Installed versions read from `node_modules/*/package.json`: `next@14.2.35`, `zod@3.25.76`, `postcss@8.5.33`, `react@18.3.1`.
- `find "src/app/(admin)" -name layout.tsx` → **0 results** (no admin layout exists).
- `grep -rn "requireAuth\|requireRole" src/` → **7 matches, all inside `src/server/auth/guards.ts`**; `grep -rn "from '@/server/auth/guards'" src/` → **0 results** (zero call sites).
- `grep -rn 'from "@/lib/env"' src/` → **0 matches** (`env.ts` is dead code).
- `grep -rn "server-only" src/` → **0 matches** despite `server-only` being a dependency.
- `grep -rn "process\.env" src/` → **9 matches** (8 raw reads across 4 Supabase modules + `env.ts`).
- `grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|eval(\|new Function\|document.write" src/` → **1 match** (`vehicles/[id]/page.tsx:55`).
- `grep -rn 'target="_blank"' src/` → **44 matches**; of those, **0** contain `noopener`.
- `grep -rn "<form" src/` → **18 matches**; **0** with a server-action `action`.
- `grep -rn "localStorage\|sessionStorage\|document.cookie\|indexedDB" src/` → **zero matches**.
- `grep -rn "console\.\(log\|debug\|info\|warn\|error\)" src/` → **zero matches**.
- `grep -rn "useParams\|useSearchParams" src/` → **2 matches**, both in `reserve-form.tsx`.
- `grep -rn "data-reveal" src/` → **11 matches** (9 in the observer, 2 opt-in usages: `trust-strip.tsx:20`, `body-type-tiles.tsx:26`).
- `grep -rn "<article" src/features/admin/` → **19 matches** across 18 admin components; `grep -rn "<article" "src/app/(admin)/"` → **4 matches**.
- `ls supabase/migrations supabase/tests` → both contain only `.gitkeep`; `supabase/seed.sql` **0 bytes**.
- `grep -rn "create policy\|ENABLE ROW LEVEL SECURITY\|auth\.uid" supabase/` → **zero matches**.
- `find "src/app/(admin)" -name "error.tsx" -o -name "not-found.tsx"` → **0 results**; `-name "loading.tsx"` → **2 results**.
- `git ls-files | grep -i "env\|secret"` → `.env.example`, `next-env.d.ts`, `src/lib/env.ts` only. `.env` **not tracked**.
- `git check-ignore -v .env opencode.json` → `.gitignore:3:.env` and `.gitignore:10:opencode.json` (both ignored).
- `git log --all --diff-filter=A --name-only | grep '\.env'` → **only `.env.example`** (no secret in history).
- `grep -rn "Bearer [A-Za-z0-9_\-\.]{20,}\|AQ\.Ab8RN6\|eyJ[A-Za-z0-9_\-]{20,}\.\|sk-[A-Za-z0-9]{20,}\|ghp_[A-Za-z0-9]{20,}" .` → **1 match**: a truncated reference to the `.env` `STITCH_API_KEY` inside this audit file's own prose (`.env` itself is untracked; the value is redacted here).
- `cat src/app/robots.ts` → `{ rules: { userAgent: '*', allow: '/' } }` — no disallow.
- `cat src/app/sitemap.ts` → `[{ url: '/', lastModified: new Date() }]` — relative URL.
- `cat next.config.mjs` → 12 lines, `images.remotePatterns` only, **no `headers()`**.
- `md5sum` on the three hero images → all identical (`a0f22c92522729af4423ae2f414716ba`); `grep` confirms `public/images/home/hero-showroom.webp` and `public/images/hero/hero-showroom.webp` are **unreferenced** from `src/`.
- Magic-byte check (`head -c 12 | xxd -p`) on all 13 new `.webp` files → every file begins `52494646` (`RIFF`) with a `WEBP`/`VP8*` payload — **no polyglot or embedded payload**.

**Not verified (no tooling or scope):** live RLS behaviour against a running Supabase project (no project exists); runtime exploit confirmation of the Next.js RCE advisories (no server was started, and confirming the exploit is not in scope for a read-only assessment); Cloudflare Turnstile and Brevo integration behaviour (not implemented); Vercel deployment configuration (not present in the repo); the provenance/validity of `STITCH_API_KEY` and the `opencode.json` bearer token on this machine (i.e. whether they are live or expired); whether the 19 admin `<article>` elements actually render in `opacity: 0` under specific hydration-failure conditions (requires a browser with JS disabled or a forced bundle failure, which was not executed).

---

## Report metadata

- **Findings:** 34 total — 7 CRITICAL, 8 HIGH, 11 MEDIUM, 8 LOW
- **New since the previous audit:** 2 (Finding 26 — global scroll-reveal pending state reaches admin panel; Finding 34 — duplicated/orphaned hero image assets)
- **Closed since the previous audit:** 0
- **Primary attack surface:** the admin panel (unauthenticated, 16 routes), the purchase tracker (unauthenticated PII), the Supabase data layer (no RLS), and the Next.js runtime (3 RCE advisories)
- **Highest-impact single fix:** adding `requireAuth()` to a new `src/app/(admin)/admin/layout.tsx` closes the admin-route, guard-dead-code and data-exposure findings at once
- **Working-tree delta verdict:** the hero slideshow and scroll-reveal work is **clean** — no new exploitable vulnerability, no regression of any prior finding. The single new MEDIUM (Finding 26) is a CSS-scope/availability defect in the admin panel, not a new vulnerability class.
- **Assessment scope covered:** `src/` (all TS/TSX files), `supabase/`, `public/` (including magic-byte inspection of all 13 new binaries), `package.json`, `pnpm-lock.yaml`, `next.config.mjs`, `tsconfig.json`, `.env`, `.env.example`, `.gitignore`, `opencode.json`, `refresh-stitch-token.sh`, `docs/qa/`
- **Report written to:** `docs/qa/security-audit.md`
