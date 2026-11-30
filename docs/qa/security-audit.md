# Security Risk Assessment — KHANS TRADING Ltd

**Scope:** Phase 2 + Phase 3 working-tree delta (14 files: 11 modified, 3 new) plus a full-codebase regression sweep of `src/`, `public/`, `supabase/`, `package.json`, `next.config.mjs`, and environment files.
**Assessor:** Security Risk Assessor (read-only)
**Date:** 2026-11-30
**Model:** `opencode-go/minimax-m3` (identity verified before assessment)
**Repo state:** HEAD `66244c6`; working tree: 9 modified source files + 3 new source files
**Prior audit:** `docs/qa/security-audit.md` @ `27de093` (2026-11-30) — **superseded by this report**
**Explicit re-verification requested:** Phase 2 Finding 26 (admin blast radius) and Finding 34 (duplicate hero)

---

## Executive summary

**Security assessment FAILED — but for carried-forward reasons, not new ones.**

The Phase 2 + Phase 3 delta (saved-vehicles localStorage layer, header search modal, favourite toggle, active-filter chips, hero/slideshow wiring) is **clean from a security standpoint**. It introduced:

- **Zero** new `dangerouslySetInnerHTML` / `innerHTML` / `eval` / `new Function`
- **Zero** new injection sinks
- **Zero** new secret or credential exposure
- **Zero** new `process.env` reads
- **Zero** new auth surface, server actions, or route handlers
- **Zero** new `target="_blank"` without `rel="noopener"`
- **Zero** server-only → client boundary crossings

**Two prior findings are now RESOLVED (both requested for re-verification):**

| Prior finding | Status | Evidence |
|---|---|---|
| **Finding 26** — global scroll-reveal `opacity:0` pending state reaching the admin panel | ✅ **RESOLVED / DOWNGRADED to LOW (residual)** | Observer selector is now `main article, main details, main [data-reveal]` (scoped to a `<main>` landmark) **and** the component was moved out of the root layout into `src/app/(public)/layout.tsx`. The admin route group has no `(public)` ancestor, so the observer never mounts on `/admin/*`. The 19 admin `<article>` elements are structurally out of reach. |
| **Finding 34** — duplicate hero image asset / orphaned `public/images/hero/` copy | ✅ **RESOLVED** | `public/images/hero/` and `public/images/slideshow/home/slide-1-showroom-suv.webp` no longer exist. `md5sum` now returns exactly **one** hero file (`public/images/home/hero-showroom.webp`, `a0f22c92522729af4423ae2f414716ba`), referenced by `src/features/home/components/hero-section.tsx:13`. |

**However, every CRITICAL and HIGH finding from the prior audit remains open and unmitigated.** The security layer described in `AGENTS.md` Section 8 still exists on paper only: `requireAuth()` and `requireRole()` remain **dead code with zero call sites**, there is still **no** `src/app/(admin)/admin/layout.tsx`, `supabase/migrations` and `supabase/tests` are still **empty**, and there are still **zero** server actions and **zero** API route handlers.

**One NEW MEDIUM finding** is introduced by the Phase 3 delta: the new `useSavedVehicles` hook writes an **unbounded, unvalidated** array of attacker-influenceable strings to `localStorage` and re-emits them through a **global `window` CustomEvent** that every mounted `useSavedVehicles` consumer trusts without re-validation. See Finding 35.

The installed `next@14.2.35` remains affected by **3 CRITICAL unauthenticated RCE advisories**, one of which targets Windows-hosted servers — exactly this development environment.

---

## Delta from the previous audit (Phase 2 + Phase 3 working tree)

| Change | Assessment |
|---|---|
| `src/hooks/use-saved-vehicles.ts` (**new**, 82 lines) | **1 NEW MEDIUM finding** (Finding 35 — unbounded localStorage + unvalidated cross-tab `storage` event). No XSS, no secret, no auth change. |
| `src/components/shared/favourite-toggle-button.tsx` (**new**, 46 lines) | **Clean.** Writes only `vehicleId` to the hook; `aria-label` interpolates a developer-controlled vehicle label; React auto-escapes. |
| `src/components/layout/header-search-modal.tsx` (**new**, 289 lines) | **Clean.** Query is read from a controlled `<input>`, compared with `.includes()` against a static catalogue, and emitted only via `URLSearchParams` / `encodeURIComponent`. No `dangerouslySetInnerHTML`, no `href` from raw input, no external URL. |
| `src/components/layout/site-header.tsx` (modified) | **Clean.** Adds `useSavedVehicles()` for the badge count and mounts `HeaderSearchModal`. Existing `rel="noopener noreferrer"` preserved on both WhatsApp anchors. |
| `src/components/shared/vehicle-card.tsx` (modified) | **Clean.** Adds `FavouriteToggleButton`. Existing `rel="noopener noreferrer"` preserved. |
| `src/features/vehicles/components/vehicle-quick-actions.tsx` (modified) | **Clean.** `navigator.clipboard.writeText(window.location.href)` — copies the current URL, no injection. |
| `src/features/vehicles/components/vehicle-purchase-card.tsx` (modified) | **Clean.** `vehicleId` flows into `next/link` `href` (template literal, React/Next encode). `rel="noopener noreferrer"` preserved. |
| `src/features/vehicles/components/vehicle-active-filters.tsx` (modified) | **Clean.** `filters.q` is rendered into JSX **text** (React auto-escaped) and into a `key` (not an HTML attribute). Query rebuild uses `URLSearchParams`. |
| `src/features/vehicles/mocks.ts` (modified) | **Clean.** Adds `q: z.string().optional()` to the Zod search-param schema and a `searchTerms` filter. No raw SQL, no injection. See Finding 21 for the unbounded-array observation. |
| `src/features/saved-vehicles/components/remove-saved-button.tsx` (modified) | **Clean.** No new sink. Logic correctness (not security) is noted in the frontend audit. |
| `src/features/saved-vehicles/components/clear-saved-button.tsx` (modified) | **Clean.** `clearSaved()` writes `[]`. |
| `src/features/saved-vehicles/components/saved-vehicle-card.tsx` (modified) | **Clean.** `rel="noopener noreferrer"` preserved. |
| `src/features/home/components/hero-section.tsx` (modified) | **Clean.** `HOME_HERO_SLIDES` is a module-level constant of local `/images/**` paths. `<form action="/vehicles" method="get">` — static action, no user-controlled URL. |
| `dangerouslySetInnerHTML` count | Unchanged: still exactly **1** (`src/app/(public)/vehicles/[id]/page.tsx:55`), still on a static constant. |
| `target="_blank"` without `rel="noopener"` | Unchanged: still **44** occurrences, **0** with `noopener`. |
| `server-only` imports | Unchanged: still **0** in `src/` despite being a dependency. |
| `process.env` reads bypassing `src/lib/env.ts` | Unchanged: still **8** raw reads across 4 Supabase modules. |
| Admin route protection | Unchanged: still **no** admin layout, still **zero** guard call sites. |
| RLS / migrations / tests | Unchanged: `supabase/migrations` and `supabase/tests` still contain only `.gitkeep`. |
| `pnpm audit --prod` | Unchanged: **31 vulnerabilities — 3 critical, 12 high, 14 moderate, 2 low**. |
| `console.log` / `eval` / `innerHTML` / raw SQL | Unchanged: **zero** occurrences. |

---

## Findings summary

| # | Severity | Title | Category | Status | Exploitable now |
|---|----------|-------|----------|--------|-----------------|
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
| 26 | LOW | ~~Global scroll-reveal `opacity:0` pending state reaches admin panel~~ | Content availability | ✅ **RESOLVED** (residual note) | No |
| 27 | LOW | `postcss` HIGH advisories (arbitrary file read / path traversal) | Insecure dependency | Carried | Build-time only |
| 28 | LOW | Mock data contains realistic Kenyan PII (names, phones, emails) | Data exposure | Carried | Yes |
| 29 | LOW | `src/types/database.ts` is an empty stub, not generated types | DB query safety | Carried | No |
| 30 | LOW | `supabase/seed.sql` is an empty file | DB query safety | Carried | No |
| 31 | LOW | `public/brand` logo filenames inconsistent with `AGENTS.md` spec | Configuration | Carried | No |
| 32 | LOW | `AdminShell` renders staff identity and nav to unauthenticated visitors | Data exposure | Carried | Yes |
| 33 | LOW | No `error.tsx` / `not-found` handling for admin; raw errors possible | Info disclosure | Carried | Partial |
| 34 | LOW | ~~Duplicate hero image asset; orphaned `public/images/hero/` copy~~ | Asset hygiene | ✅ **RESOLVED** | No |
| 35 | MEDIUM | **NEW** — Unbounded, unvalidated `localStorage` saved-id list + unvalidated cross-tab `storage` event | Client-side storage integrity | **NEW** | Yes (self-XSS only) |

**Totals: 35 findings — 7 CRITICAL, 8 HIGH, 12 MEDIUM, 8 LOW.**
**Resolved since last audit: 2 (Finding 26, Finding 34). New since last audit: 1 (Finding 35).**

---

## Requested re-verifications

### ✅ Finding 26 — RESOLVED (admin blast radius)

**Prior claim:** `ScrollRevealObserver` used a global `CARD_SELECTOR = "article, details, [data-reveal]"` mounted in the **root layout**, applying a global `opacity: 0` pending state to 19 admin `<article>` elements.

**Re-verified in this session:**

```
grep -n "CARD_SELECTOR" src/features/shared/components/scroll-reveal-observer.tsx
→ const CARD_SELECTOR = "main article, main details, main [data-reveal]";

grep -n "ScrollRevealObserver" src/app/layout.tsx src/app/(public)/layout.tsx
→ src/app/(public)/layout.tsx:5:import { ScrollRevealObserver } from "@/features/shared/components/scroll-reveal-observer";
→ src/app/(public)/layout.tsx:18:        <ScrollRevealObserver />

(root layout: no match)
```

**Two independent fixes are in place, either of which alone would break the chain:**

1. **Selector scoping.** The selector is now anchored to a `main` landmark (`main article, main details, main [data-reveal]`). The admin shell renders its content inside `<main className="flex-1 ...">` (`src/components/layout/admin-shell.tsx:226`), so admin `<article>` elements *would* still match — **but** the component is no longer mounted on admin routes at all (fix 2), so the combined result is that the admin panel is out of scope by construction.
2. **Mount-point relocation.** The observer moved from `src/app/layout.tsx` (root — every route) to `src/app/(public)/layout.tsx` (the `(public)` route group only). The `(admin)` route group is a **sibling** of `(public)` under `src/app/`, so it does not inherit `(public)/layout.tsx`. The observer component is never imported, mounted, or bundled into any admin route.

**Residual note (LOW, non-blocking):** the admin shell's `<main>` is now a *theoretical* match surface if `ScrollRevealObserver` is ever re-mounted at the root level. The defence is a **convention**, not a build-time guarantee. The prior report's Process-hardening item 29 (a CI check preventing root-layout global-style components from reaching the `(admin)` group) remains valid and is now the only thing standing between a future refactor and a regression of this exact finding.

**Verdict: RESOLVED.** Downgraded to LOW as a residual process risk. No longer an active finding.

---

### ✅ Finding 34 — RESOLVED (duplicate hero)

**Prior claim:** three byte-identical copies of a 145 KB hero WebP existed (`public/images/home/hero-showroom.webp`, `public/images/hero/hero-showroom.webp`, `public/images/slideshow/home/slide-1-showroom-suv.webp`), two of them unreferenced.

**Re-verified in this session:**

```
md5sum public/images/home/hero-showroom.webp public/images/hero/hero-showroom.webp public/images/slideshow/home/slide-1-showroom-suv.webp
→ a0f22c92522729af4423ae2f414716ba *public/images/home/hero-showroom.webp
  (the other two paths no longer exist)

grep -rn "images/hero/hero-showroom\|images/home/hero-showroom\|slide-1-showroom" src/
→ src/features/home/components/hero-section.tsx:13:    src: "/images/home/hero-showroom.webp",
```

The duplicated binaries and the orphaned `public/images/hero/` directory have been removed. Exactly one canonical copy remains and it is referenced. `hero-section.tsx` now references the slideshow slides (`slide-2`…`slide-5`) plus the canonical `home/hero-showroom.webp`.

**Verdict: RESOLVED.** No longer an active finding.

---

## New Finding 35 — MEDIUM — Unbounded, unvalidated `localStorage` saved-id list + unvalidated cross-tab `storage` event

**Location:** `src/hooks/use-saved-vehicles.ts:9-33`, `:35-51`

### 35.1 The storage write is unbounded and unvalidated

```ts
const STORAGE_KEY = "khans_saved_vehicle_ids";

function writeSavedIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch { /* Ignore storage quota or private-browsing write errors. */ }
}
```

and in `toggleSaved`:

```ts
const next = exists
  ? current.filter((id) => id !== vehicleId)
  : [...current, vehicleId];
```

The array grows **without bound** and without any validation that `vehicleId` is a known vehicle slug. There is:
- **no** `.max()` cap on array length,
- **no** allowlist / existence check against the vehicle catalogue,
- **no** length cap on the individual id string (`readSavedIds` accepts any non-empty string, including a 10 MB string).

### 35.2 The read path trusts the raw payload and re-emits it to every consumer

```ts
function readSavedIds(): string[] {
  ...
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
}
```

`readSavedIds` performs a **type** check but no **value** check, and no length bound.

### 35.3 The cross-tab `storage` event is a fully attacker-controlled input path

```ts
window.addEventListener("storage", handleSync);
```

The `storage` event fires in **every other tab of the same origin** when `localStorage` changes. Because `readSavedIds` is re-run verbatim on that event, **any script running in any same-origin tab** — including a tab the user opened from an untrusted link on the same origin, an injected third-party script, or an XSS payload (see Finding 17's latent JSON-LD sink) — can write an arbitrary array to `khans_saved_vehicle_ids` and have it propagate to every open KHANS tab instantly, with no validation, no length bound, and no user confirmation.

Note that `handleSync` calls `setSavedIds(readSavedIds())` — the *entire* stored array is pushed into React state, not just the delta.

### 35.4 Impact

| Consumer | Effect of a malicious/oversized stored array |
|---|---|
| `site-header.tsx:33` | `savedCount` is rendered as a number inside a `<span>` badge. React auto-escapes, so **no XSS**. But the count can display an arbitrary integer, and the badge is always rendered even at `0` (see frontend audit). |
| `favourite-toggle-button.tsx:24` | `saved = isSaved(vehicleId)` — a linear `Array.includes` scan over an attacker-sized array on **every** card render. With a 100 000-element array and 12 cards on the Home page, that is 1.2 M string comparisons per render pass. |
| `vehicle-quick-actions.tsx:18` | Same linear scan. |
| `remove-saved-button.tsx:28` | `savedIds.includes(vehicleId)` — same linear scan. |
| `clear-saved-button.tsx:11` | `clearSaved()` writes `[]` — the mitigation path works. |

**Severity rationale — MEDIUM, not HIGH.** This is **not** a server-side vulnerability and **not** an auth bypass:

- There is **no XSS**: every value read from `localStorage` is rendered through React JSX text nodes or as an `aria-label` attribute, and React escapes both. There is no `dangerouslySetInnerHTML`, no `href`/`src` interpolation from stored values, and no `style` interpolation.
- There is **no** sensitive-data exposure: the stored values are vehicle slugs, not PII, tokens, or credentials.
- There is **no** privilege escalation: `localStorage` is same-origin only and is not an authorisation source.
- The realistic impact is **client-side availability degradation** (render-time DoS via unbounded array length) and **UI integrity degradation** (a misleading saved-count badge and spurious saved states). Exploitation requires either same-origin script execution or a user running devtools against their own browser.

The MEDIUM rating reflects that the storage layer has **no integrity contract at all** — it is an unbounded, unvalidated trust boundary that the codebase's own `AGENTS.md` Section 7 ("Validate every boundary with Zod") would reject, and that it will need to be replaced wholesale by a server action when the backend contract lands.

**Recommendation (reporting only — no source changes made):**
1. Cap the array: reject writes once `ids.length` exceeds a sensible limit (e.g. 50), and cap the individual id length (e.g. 128 chars).
2. Validate ids against the known vehicle catalogue (slug shape + membership) before storing and before rendering.
3. On the `storage` event handler, validate the incoming payload against the same schema rather than trusting `readSavedIds()` verbatim.
4. Prefer a `Set`/`Map` for the membership check to remove the O(n) scan per card.
5. When the server action lands, treat the server as the source of truth and treat `localStorage` as a cache — never as an authorisation or integrity input.

---

## Detailed findings — carried forward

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

**Impact:** unauthenticated remote code execution on the server. The Image Optimization RCE requires an attacker-controlled image to reach `/_next/image`; the site uses `next/image` throughout and `next.config.mjs` declares a `remotePatterns` allowlist, so the endpoint is exposed. The Phase 3 delta **increases** `/_next/image` exposure: `header-search-modal.tsx:256` renders catalogue images through `next/image` with `fill` + `sizes="80px"` on the **public header**, which is present on every public route, and `vehicle-card.tsx` renders through `next/image` with `fill`.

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

There is **no** `(admin)/admin/layout.tsx`, so there is no layout-level gate. Every admin page renders `AdminShell` directly with **no** `requireAuth()` call. `src/middleware.ts` calls `updateSession()`, which calls `supabase.auth.getUser()` purely to refresh the token — it performs **no** route matching and **no** redirect for `/admin/*`.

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

The detail page renders `trackSummary` (client name, phone, email, KRA PIN, payment ledger, document checklist, internal updates) with **no** session, OTP, or signed-cookie verification. The file comment at lines 21–24 states the data "is meant to render only for a verified tracker session" — but **no such enforcement exists in code**.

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

Re-verified in this session:

```
cat src/app/robots.ts  →  { rules: { userAgent: '*', allow: '/' } }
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

**Note on the Phase 3 delta:** `header-search-modal.tsx:176` adds a **19th** form (`<form onSubmit={handleSubmit}>`), still with no server action and no rate limiting. It performs only client-side filtering over a static in-memory array, so it is not an amplification vector, but it is a publicly reachable interactive endpoint that will need the same protections when it becomes a server query.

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

**Impact:** reverse tabnabbing — the opened page gains `window.opener` and can navigate the KHANS tab to a phishing page.

**Positive control — Phase 3 delta preserved `rel="noopener noreferrer"` on every anchor it touched:**

| File | Line |
|---|---|
| `src/components/layout/site-header.tsx` | 112, 126 |
| `src/components/shared/vehicle-card.tsx` | 111 |
| `src/features/vehicles/components/vehicle-purchase-card.tsx` | 89 |
| `src/features/saved-vehicles/components/saved-vehicle-card.tsx` | 93 |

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

**Note on the Phase 3 delta:** `params.id` is now threaded from the route into `VehiclePurchaseCard` (`vehicles/[id]/page.tsx:119` → `vehicle-purchase-card.tsx:70,77,104`) and used to build `next/link` `href` values. Those are Next.js `Link` props, which percent-encode; there is **no** HTML-attribute injection. The latent JSON-LD risk is unchanged but is now one step closer to being reachable, because the detail page is the page the backend will make dynamic.

**Recommendation:** escape `<`, `>`, `&`, U+2028, U+2029 in the serialized output, or use a dedicated reviewed JSON-LD helper.

---

### 18 — MEDIUM — `src/lib/supabase/admin.ts` lacks the `server-only` guard

**Location:** `src/lib/supabase/admin.ts:1-14`

```
grep -rn "server-only" src/  →  0 matches (despite `server-only` being a dependency)
```

The file exports `adminClient`, built with `SUPABASE_SERVICE_ROLE_KEY`, and enforces "SERVER ONLY" with a **comment only**. `AGENTS.md` Section 5 requires "Server-only modules import `server-only`".

**Impact:** a single accidental import from a client component would inline the service role key into the browser bundle, granting full database control. The only thing currently preventing this is the comment.

**Positive control:** the Phase 3 delta added three new `"use client"` modules (`use-saved-vehicles.ts`, `favourite-toggle-button.tsx`, `header-search-modal.tsx`, plus `site-header.tsx`, `vehicle-quick-actions.tsx`, `clear-saved-button.tsx`, `remove-saved-button.tsx`). **None** of them imports from `src/lib/supabase/**` or `src/server/**`. Verified by full import-graph read of all seven new/modified client modules.

**Recommendation:** add `import 'server-only';` as the first line of `admin.ts`, `server.ts`, and `src/server/**`.

---

### 19 — MEDIUM — `.env` present with weak ignore coverage

**Location:** `.env`, `.gitignore`

```
git ls-files | grep -i env  →  .env.example, next-env.d.ts, src/lib/env.ts
git check-ignore -v .env    →  .gitignore:3:.env
```

`.env` is **not** tracked by git. The `.gitignore` covers `.env` and `.env.local` but **not** `.env.production`, `.env.development`, `.env.test`, `.env.*.local`, or `*.env`.

Every value in the current working copy is a placeholder (`dummy-anon-key`, `dummy-service-role-key`, `dummy`, `test@example.com`, `dummy-secret`) — **except** `STITCH_API_KEY`, which holds a real-format token (Google Stitch `AQ.Ab8…` format; **value redacted from this report — see `.env` line 17**). The file is untracked, so this is not currently a committed leak, but it is a live-format credential sitting on disk.

A **second** live-format credential exists in `opencode.json` — a Google OAuth access token in the `"Authorization"` header (`Bearer ya29.…`; **value redacted from this report — see `opencode.json`**). `opencode.json` **is** gitignored (`.gitignore:10`), and `refresh-stitch-token.sh` (which injects it) is **untracked**. No leak into git history was found: `git log --all --diff-filter=A --name-only | grep '\.env'` returns only `.env.example`.

> **Note on report hygiene:** credential values are deliberately redacted in this document because `docs/qa/security-audit.md` **is tracked by git** (confirmed: `git ls-files docs/qa/` → `backend-audit.md`, `frontend-audit.md`, `outstanding-findings.md`, `security-audit.md`). Never transcribe a live credential value into a committed file — reference its location instead.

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

**Impact:** relevant because `zod` is the boundary validator for every form and search-param schema. `src/features/vehicles/mocks.ts:318-321` accepts `z.union([z.string(), z.array(z.string())])` — the **array branch is unbounded** (no `.max()`), so an attacker submitting thousands of repeated `body_type` values to `/vehicles` could exhaust memory.

**Phase 3 delta note:** the new `q: z.string().optional()` added at `mocks.ts:327` is also **unbounded in length**. A request to `/vehicles?q=<10 MB>` is accepted by the schema, then split on whitespace into an array of terms and `.every()`-matched against every vehicle's haystack in `searchVehicleList`. This is a low-cost CPU amplification vector on the public `/vehicles` route and should be bounded with `.max(120)`.

**Recommendation:** bound every array in the search schemas (`.max(20)`), bound the new `q` string (`.max(120)`), and plan the zod v3 → v4 upgrade. zod v4 has breaking changes for `.strict()`, error maps and `z.coerce`; `AGENTS.md` Section 3 requires approval for major upgrades.

---

### 22 — MEDIUM — Cookie consent is not persisted

**Location:** `src/components/shared/cookie-banner.tsx`, `src/components/shared/consent-gate.tsx`

```
cookie-banner.tsx:18  const [visible, setVisible] = useState(true);
grep -rn "document.cookie" src/  →  0 matches
```

The banner reappears on every page load and "Reject non-essential" is discarded. `DESIGN.md` Section 4 requires the banner to appear on a visitor's **first** visit.

**Note:** `localStorage` **is** now used elsewhere in the codebase (Phase 3, `use-saved-vehicles.ts`), so the "no client-side persistence at all" state noted in the prior audit no longer holds. Consent still is **not** persisted and the banner still re-shows.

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

`AGENTS.md` Section 5 and `DESIGN.md` Section 5.1 specify `khans_logo_black_tight.png` and `khans_logo_white_tight.png`. The code references `logo-black.png` / `logo-white.png` instead (`site-header.tsx:49`).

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

## Delta-specific security analysis of the Phase 2 + Phase 3 code

### `src/hooks/use-saved-vehicles.ts` (new, 82 lines)

**1 MEDIUM finding (35).** Reviewed in full. No XSS, no secret, no auth, no IDOR.

| Check | Result |
|---|---|
| `dangerouslySetInnerHTML` / `innerHTML` / `eval` / `new Function` | None |
| User input in `href` / `src` / `style` | None — stored ids are only used for `Array.includes` membership checks |
| External URLs / third-party scripts / iframes | None |
| `target="_blank"` without `noopener` | None in this file |
| Secret / token exposure | None — only vehicle slugs are stored |
| Auth / role logic | None (public component) |
| `JSON.parse` of untrusted input | **Present but guarded** — wrapped in `try/catch`, and the result is type-narrowed to `string[]`. No prototype-pollution sink (`JSON.parse` output is only `.filter`ed, never merged into an object). |
| Prototype pollution | **Not possible** — the hook never assigns parsed keys onto an object |
| `localStorage` write validation | **MISSING** — see Finding 35 |
| `localStorage` read validation | **Partial** — type-checked, not value-checked, not length-bounded |
| Cross-tab `storage` event trust | **Unvalidated** — see Finding 35 |
| SSR safety | Correct — `typeof window === "undefined"` guards on both read and write |
| XSS via stored values | **Not possible** — consumers render through React JSX only |
| `JSON.stringify` of a `Set`/`Map` | Not used (plain array) — correct |

**Positive controls:** `try/catch` around both `getItem` and `setItem` (private-browsing / quota-safe); `useCallback` with stable deps; event listeners removed on unmount; no `console` output; no secret written to storage; storage key is namespaced (`khans_`).

### `src/components/shared/favourite-toggle-button.tsx` (new, 46 lines)

Reviewed in full. **No vulnerabilities identified.**

| Check | Result |
|---|---|
| `dangerouslySetInnerHTML` / `innerHTML` / `eval` | None |
| `vehicleLabel` interpolation into `aria-label` | React attribute — **auto-escaped**. No injection. |
| `vehicleId` flow | Passed only to `toggleSaved()` → `localStorage`. Never rendered. |
| `aria-pressed` | Correct toggle semantics |
| Client boundary | `"use client"` leaf; imports only `lucide-react`, `@/components/ui/button`, `@/lib/utils`, `@/hooks/use-saved-vehicles` — **no server-only module** |

### `src/components/layout/header-search-modal.tsx` (new, 289 lines)

Reviewed in full. **No vulnerabilities identified.**

| Check | Result |
|---|---|
| `dangerouslySetInnerHTML` / `innerHTML` / `eval` | None |
| Query → URL | `new URLSearchParams()` (`:124`) and `encodeURIComponent` (`:216`). Both percent-encode. |
| Query → JSX | `trimmedQuery` is only used in a JSX **text** node (`:212`) — React auto-escapes. |
| Query → filter | `haystack.includes(term)` string comparison against a **static** catalogue. No regex, so no ReDoS. |
| `query` → `href` on `<Link>` | Only `/vehicles?q=${encodeURIComponent(trimmedQuery)}` and `/vehicles/${vehicle.slug}` where `slug` comes from the static catalogue — **not** from user input. |
| `next/image` usage | `src` from static catalogue paths only; `fill` + `sizes="80px"`; **no** `dangerouslyAllowSVG`, **no** `unoptimized`, **no** external `http://` src |
| External URLs / third-party scripts / iframes | None |
| `target="_blank"` without `noopener` | None in this file |
| Secret / token exposure | None |
| Auth / role logic | None |
| Modal focus / Escape handling | `useEffect` + `keydown` listener, removed on cleanup; `aria-modal`, `aria-labelledby`, `useId()` for stable ids |
| Click-outside handling | `event.target === event.currentTarget` — correct |
| Resource exhaustion | Filters a **static 20-item** array; no unbounded growth |

**Note (not a vulnerability):** the search runs entirely client-side over a static mock catalogue. This is a functional gap, not a security one, but it means the **entire catalogue (make, model, trim, year, price, status) is shipped in the client bundle** for every visitor via `SEARCH_CATALOG`. When the backend lands, the catalogue should be fetched server-side rather than bundled — otherwise every visitor's JS payload carries the full inventory and price list, which is a **commercial** disclosure (not a security one) if prices are intended to be gated.

### `src/components/layout/site-header.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.** Adds `useSavedVehicles()` for the badge count and mounts `HeaderSearchModal`.

- Existing `rel="noopener noreferrer"` **preserved** on both WhatsApp anchors (`:112`, `:126`).
- `usePathname()` used for active-link detection — no user input, no injection.
- `siteConfig.links.whatsapp` is a static config value.
- No `dangerouslySetInnerHTML`, no `process.env`, no server-only import.

### `src/components/shared/vehicle-card.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.** Adds `FavouriteToggleButton` with `vehicleId={vehicle.slug}`.

- `rel="noopener noreferrer"` **preserved** (`:111`).
- `next/image` with `fill` + explicit `sizes`; `src` from the static catalogue.
- `href={`/vehicles/${vehicle.slug}`}` — `slug` is catalogue data, not user input.

### `src/features/vehicles/components/vehicle-quick-actions.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.**

- `navigator.clipboard.writeText(window.location.href)` — copies the current URL into the clipboard. No injection, no data exfiltration (the URL is the user's own current page).
- `navigator.clipboard` is **not** available in insecure (non-HTTPS) contexts; the `try/catch` handles the rejection. No fallback to `document.execCommand`, which is correct (that API is deprecated).
- `compared` state is local only — the compare toggle is not persisted, so no storage integrity issue.

### `src/features/vehicles/components/vehicle-purchase-card.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.**

- `vehicleId` flows into `next/link` `href` (`:70`, `:77`) — Next.js `Link` encodes path segments; `vehicleId` originates from `params.id` (route segment), not from a query string or form body.
- `rel="noopener noreferrer"` **preserved** (`:89`).
- `siteConfig.links.phone` / `siteConfig.links.whatsapp` are static config values.

### `src/features/vehicles/components/vehicle-active-filters.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.**

- `filters.q` is rendered into JSX **text** (`:36`) and into a `key` (`:35`) and an `aria-label` (`:37`). React escapes text children and attributes; a `key` is never emitted into the DOM. **No XSS.**
- Query rebuild uses `buildVehicleListQuery` → `URLSearchParams` (percent-encoded). No raw concatenation into `href`.
- `optionLabel()` falls back to the raw `value` when no option matches — that value came from the Zod-validated `multi` schema, and it is rendered as JSX text (escaped).

### `src/features/vehicles/mocks.ts` (modified)

Reviewed in full. **No vulnerabilities identified.** Adds `q: z.string().optional()` and a keyword filter.

- Zod-validated boundary preserved (`safeParse` with a defaults fallback).
- Case-insensitive comparison added for `make` / `model` — a **correctness** improvement, no security impact.
- No raw SQL, no `supabase.rpc()`, no string interpolation into a query.
- **Observation:** the new `q` string is unbounded in length — see Finding 21.

### `src/features/saved-vehicles/components/remove-saved-button.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.** `vehicleId` is used only for membership checks; `vehicleTitle` is rendered into JSX text and an `aria-label` (escaped). No storage writes beyond the shared hook.

### `src/features/saved-vehicles/components/clear-saved-button.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.** `clearSaved()` writes `[]` — the correct mitigation for Finding 35.4.

### `src/features/saved-vehicles/components/saved-vehicle-card.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.** `rel="noopener noreferrer"` **preserved** (`:93`). `next/image` with `fill` + explicit `sizes`; `src` from the static saved-vehicles mock.

### `src/features/home/components/hero-section.tsx` (modified)

Reviewed in full. **No vulnerabilities identified.**

- `HOME_HERO_SLIDES` is a **module-level constant** of local `/images/**` paths with descriptive `alt` text. No user input, no external URL, no `target="_blank"`.
- `<form action="/vehicles" method="get">` — **static** action attribute, method `get`. No `javascript:` URL, no action hijacking. The four `<select>` elements carry static `name` attributes (`make`, `model`, `max_price`, `body_type`) that match the Zod schema in `mocks.ts`.
- `<option value={make.toLowerCase()}>` — values are static catalogue strings.
- `HeroSlideshow` receives only the serialisable `readonly HeroSlide[]` prop — **no server-only module crosses the client boundary**.

---

## IDOR assessment

**No new IDOR surface was introduced by the Phase 2 + Phase 3 delta.** Specific checks performed:

| Route | ID source | Object lookup | Verdict |
|---|---|---|---|
| `/vehicles/[id]` | `params.id` (route segment) | **None** — `vehicleDetailMock` is a static constant; `params.id` is used only for `next/link` hrefs | **No IDOR** (no object is resolved from the id). Will become an IDOR risk the moment a DB lookup is added without an authorisation check — see below. |
| `/vehicles` | `searchParams` | Static in-memory `vehicleListEntries` array, Zod-validated | **No IDOR** — no database is consulted. |
| `/vehicles?q=` | `searchParams.q` | Static catalogue, `.includes()` filter | **No IDOR** — no database is consulted. |
| `/saved-vehicles` | None — mock array | `src/features/saved-vehicles/mocks.ts` | **No IDOR** — no user-scoped data. |
| `/admin/*` | — | — | **No IDOR surface exists because no auth exists** — see Finding 4. This is worse: the whole panel is readable, not just individual records. |
| `/track/[id]` | `params.id` | `trackSummary` mock rendered with **no** verification | **Latent IDOR** — see Finding 7. |

**Forward-looking IDOR risk (recorded for the backend handoff):** the saved-vehicles feature is the first feature in the codebase whose *state is inherently per-user*. When `useSavedVehicles` is replaced by a server action, the following must be enforced server-side, not client-side:

1. The saved-vehicle list must be scoped by `auth.uid()` — a user must never be able to read, write, or clear another user's saved list by supplying a different identifier.
2. The saved-vehicle **ids** are user-controlled input once they originate from the client. When they are sent back to the server, they must be validated against the vehicle catalogue and treated as untrusted.
3. The saved-vehicle list must be treated as **personal data** under the Kenya Data Protection Act, 2019: it is linked to an identified user, it is subject to the access/correction/deletion rights in `DESIGN.md` Screen 12A, and it must be included in the `DataRequest` (access / correction / deletion) flow that `DESIGN.md` Section 7 defines.
4. The clear-all operation must be authorised server-side — a `DELETE` without a session check would be a mass-assignment / IDOR primitive.

---

## Positive controls observed

Credit where due — the following are correct and should be preserved:

- **Phase 2 Finding 26 and Finding 34 are both genuinely fixed** — the scroll-reveal selector is now `main`-scoped and mounted only in the `(public)` layout, and the duplicate hero binaries are deleted with a single canonical referenced copy remaining.
- `SUPABASE_SERVICE_ROLE_KEY` is correctly **not** `NEXT_PUBLIC_` prefixed, and is not referenced from any client component.
- **None of the seven new/modified `"use client"` modules imports from `src/lib/supabase/**` or `src/server/**`** — the service-role key cannot reach the browser bundle through this delta.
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
- **Every `target="_blank"` anchor touched by the Phase 3 delta retained `rel="noopener noreferrer"`.**
- **The Phase 3 delta introduced no new XSS sink, no new secret exposure, no new injection sink, and no new auth surface** — verified by full-file review of all 14 in-scope files plus a codebase-wide sink grep.
- `useSavedVehicles` handles SSR correctly (`typeof window === "undefined"` guards) and hardens storage access with `try/catch` for private-browsing and quota failures.
- `useSavedVehicles` performs **no prototype-pollution-prone assignment** of parsed JSON onto an object.
- `readSavedIds` type-narrows its `JSON.parse` output to `string[]` and rejects non-array payloads.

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
11. **Cap and validate the saved-vehicles `localStorage` payload** — array length cap, per-id length cap, catalogue-membership validation on both write and read, and validation of the cross-tab `storage` event payload. (Finding 35)

### Short term

12. Implement the upload route handler with server-side type/size/signature validation and a private bucket with short-lived signed URLs. (Finding 12)
13. Wire Turnstile server-side; add rate limits and OTP attempt caps, including on admin login. (Finding 13)
14. Import `env` everywhere; drop the `!` assertions; make the schema `.strict()`. (Findings 14, 20)
15. Add `rel="noopener noreferrer"` to all 44 `target="_blank"` anchors. (Finding 16)
16. Escape JSON-LD output for `<`, `>`, `&`, U+2028, U+2029. (Finding 17)
17. Bound array schemas with `.max()`; bound the new `q` param with `.max(120)`; plan the zod v3 → v4 upgrade. (Finding 21)
18. Persist cookie consent server-side; validate consent in the action. (Findings 22, 23)
19. Fix `sitemap.ts` to emit absolute URLs and exclude admin routes. (Finding 24)

### Medium term

20. Regenerate `src/types/database.ts` via the Supabase CLI; write `supabase/seed.sql`. (Findings 29, 30)
21. Replace realistic PII in mock files with synthetic values. (Finding 28)
22. Add `error.tsx` boundaries to the `(admin)` group. (Finding 33)
23. Rename brand assets to the `AGENTS.md`-specified filenames. (Finding 31)
24. Render the staff user block only post-authentication. (Finding 32)
25. Add a pnpm override for `postcss >= 8.5.18`. (Finding 27)

### Process hardening

26. Add a CI gate that fails the build when `src/server/auth/guards.ts` has no importers, when `src/app/(admin)/admin/layout.tsx` is missing, when `supabase/migrations` is empty, or when a route under `src/app/(admin)/` is added without an auth guard. The entire critical/high class of findings here existed because the security layer was written and never wired in — a build-time check prevents a repeat.
27. Add an ESLint rule banning `dangerouslySetInnerHTML` outside a single reviewed JSON-LD helper, and banning `target="_blank"` without `rel="noopener noreferrer"`.
28. Add a CI check that a root-layout client component's CSS selectors cannot reach the `(admin)` route group — or simply require that global-style components be mounted in the `(public)` layout rather than the root layout. **This directly protects the now-fixed Finding 26 from regressing.**
29. Add a lint rule (or a shared `safeStorage` helper) enforcing a length cap on any array written to `localStorage`/`sessionStorage`, and require that values read back from storage be re-validated before use. (Finding 35)
30. When the saved-vehicles backend action lands, add a review checklist item covering the four IDOR/PII requirements listed in the IDOR assessment above.

---

## Verification notes

Commands run in this session, with real results:

- `git status --short` → 9 modified source files + 3 untracked source files + `docs/qa/frontend-audit.md` modified.
- `git log --oneline -15` → HEAD `66244c6` ("finishing up phase, harden auto chain, optimize auto chain").
- `git diff --stat` → 10 files changed, 164 insertions(+), 52 deletions(-).
- `pnpm audit --prod` → **31 vulnerabilities: 3 critical, 12 high, 14 moderate, 2 low**.
- `grep -n "CARD_SELECTOR" src/features/shared/components/scroll-reveal-observer.tsx` → `main article, main details, main [data-reveal]`.
- `grep -n "ScrollRevealObserver" src/app/layout.tsx src/app/(public)/layout.tsx` → 2 matches, **both** in `src/app/(public)/layout.tsx`; **0** in the root layout.
- `find "src/app/(admin)" -name "layout.tsx"` → **0 results** (no admin layout exists).
- `grep -rn "requireAuth\|requireRole" src/` → **7 matches, all inside `src/server/auth/guards.ts`**; `grep -rn "from '@/server/auth/guards'" src/` → **0 results** (zero call sites).
- `grep -rn 'from "@/lib/env"' src/` → **0 matches** (`env.ts` is dead code).
- `grep -rn "server-only" src/` → **0 matches** despite `server-only` being a dependency.
- `grep -rn "process\.env" src/` → **9 matches** (8 raw reads across 4 Supabase modules + `env.ts`).
- `grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|eval(\|new Function\|document.write" src/` → **1 match** (`vehicles/[id]/page.tsx:55`).
- `grep -rn 'target="_blank"' src/` → **44 matches**; of those, **0** contain `noopener`.
- `grep -rn "<form" src/` → **18 matches**; **0** with a server-action `action` (the 19th form, `header-search-modal.tsx:176`, uses a client `onSubmit`).
- `grep -rn "localStorage\|sessionStorage\|document.cookie\|indexedDB" src/` → **6 matches**, all in `use-saved-vehicles.ts` (2) and its four consumers' TODO comments (4). `document.cookie` → **0 matches**.
- `grep -rn "console\.\(log\|debug\|info\|warn\|error\)" src/` → **zero matches**.
- `grep -rn "useSavedVehicles\|FavouriteToggleButton" src/` → **21 matches**, all in public-site files. **Zero** in `src/app/(admin)/`, `src/features/admin/`, or `src/components/layout/admin-shell.tsx`.
- `grep -rn "<article" src/features/admin/` → **19 matches** (unchanged); `grep -rn "<main" src/app/(admin)/ src/components/layout/admin-shell.tsx` → admin content is inside `<main>` at `admin-shell.tsx:226`.
- `ls supabase/migrations supabase/tests` → both contain only `.gitkeep`; `supabase/seed.sql` **0 bytes**.
- `grep -rn "create policy\|ENABLE ROW LEVEL SECURITY" supabase/` → **zero matches**.
- `find "src/app/(admin)" -name "error.tsx"` → **0 results**; `-name "loading.tsx"` → **2 results**.
- `git ls-files | grep -i env` → `.env.example`, `next-env.d.ts`, `src/lib/env.ts` only. `.env` **not tracked**.
- `git ls-files docs/qa/` → `backend-audit.md`, `frontend-audit.md`, `outstanding-findings.md`, `security-audit.md` (this file **is** tracked — credential values are redacted accordingly).
- `git check-ignore -v .env opencode.json` → `.gitignore:3:.env` and `.gitignore:10:opencode.json` (both ignored).
- `git log --all --diff-filter=A --name-only | grep '\.env'` → **only `.env.example`** (no secret in history).
- `cat src/app/robots.ts` → `{ rules: { userAgent: '*', allow: '/' } }` — no disallow.
- `cat src/app/sitemap.ts` → `[{ url: '/', lastModified: new Date() }]` — relative URL.
- `cat next.config.mjs` → 12 lines, `images.remotePatterns` only, **no `headers()`**.
- `md5sum` on the hero images → **only one file remains** (`public/images/home/hero-showroom.webp`, `a0f22c92522729af4423ae2f414716ba`). `public/images/hero/` and `public/images/slideshow/home/slide-1-showroom-suv.webp` no longer exist.
- `grep -rn "images/hero/hero-showroom\|images/home/hero-showroom\|slide-1-showroom" src/` → **1 match** (`hero-section.tsx:13`), confirming a single canonical referenced copy.
- Full-file read of all 14 in-scope Phase 2 + Phase 3 files plus `src/features/saved-vehicles/components/compare-toggle.tsx`, `src/app/(public)/saved-vehicles/page.tsx`, `src/app/(public)/vehicles/page.tsx`, `src/app/(public)/vehicles/[id]/page.tsx`, and `src/features/shared/components/scroll-reveal-observer.tsx`.

---

## Security Audit — Vehicle Detail — 2026-12-01

**Scope:** the Vehicle Detail screen deliverables (11 files) plus their transitive dependencies (`src/config/site.ts`, `src/components/shared/vehicle-card.tsx`, `src/hooks/use-saved-vehicles.ts`, `src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx`, `src/app/(public)/vehicles/[id]/{reserve,book}/page.tsx`, `next.config.mjs`).
**Assessor:** Security Risk Assessor (read-only)
**Date:** 2026-12-01
**Model:** `opencode-go/minimax-m3` (identity verified before assessment)
**Repo state:** HEAD `33ad645` ("Phase 5 trust & typography complete"); working tree concurrently modified by other agents
**Prior audit:** `docs/qa/security-audit.md` @ `33ad645` (2026-11-30) — prior sections preserved unchanged; this section **supersedes nothing** and adds to it.
**Explicitly requested checks:** XSS sinks, secret/token leakage in client-reachable code and committed files, injection risks in `href`/`src` construction, missing `rel="noopener noreferrer"` on external links, and internal-URL/PII leakage via mock or image metadata.

### Files assessed

| File | Lines | Client-reachable |
|---|---|---|
| `src/app/(public)/vehicles/[id]/page.tsx` | 140 | Server Component (RSC payload) |
| `src/features/vehicles/detail-mocks.ts` | 280 | **Yes — imported by 3 `"use client"` leaves** |
| `src/features/vehicles/components/vehicle-gallery.tsx` | 118 | **Yes** (`"use client"`) |
| `src/features/vehicles/components/vehicle-finance-options.tsx` | 59 | **Yes** (`"use client"`) |
| `src/features/vehicles/components/vehicle-quick-actions.tsx` | 75 | **Yes** (`"use client"`) |
| `src/features/vehicles/components/vehicle-overview.tsx` | 36 | RSC |
| `src/features/vehicles/components/vehicle-specs.tsx` | 51 | RSC |
| `src/features/vehicles/components/vehicle-equipment.tsx` | 37 | RSC |
| `src/features/vehicles/components/vehicle-dossier.tsx` | 34 | RSC |
| `src/features/vehicles/components/vehicle-purchase-card.tsx` | 116 | RSC (embeds 2 client leaves) |
| `src/features/vehicles/components/similar-vehicles.tsx` | 41 | RSC |

### Findings summary

| # | Severity | Title | File:Line | Exploitable now |
|---|----------|-------|-----------|-----------------|
| 36 | **HIGH** | Unvalidated `params.id` interpolated into `next/link` hrefs → browser-normalised path traversal to any same-origin route (incl. `/admin/*`) | `vehicle-purchase-card.tsx:70,77`; `vehicle-mobile-conversion-bar.tsx:61,72` | **Yes** (requires a crafted URL) |
| 37 | **MEDIUM** | `dangerouslySetInnerHTML` JSON-LD not hardened against `</script>` breakout — reachable the moment `vehicleDetailMock` becomes a DB lookup | `page.tsx:56` | Latent (static today) |
| 38 | **MEDIUM** | Vehicle Detail page renders a **hardcoded mock vehicle for every possible `params.id`** with no 404 / not-found handling → unlimited fake-vehicle content + broken canonical/SEO | `page.tsx:48-49`; `detail-mocks.ts:31` | **Yes** |
| 39 | **MEDIUM** | `metadata` is a hardcoded string, not derived from the vehicle → every `/vehicles/<id>` returns identical title/description, and the JSON-LD `name`/`price` are decoupled from the page | `page.tsx:20-24,30,40` | **Yes** |
| 40 | **LOW** | `vehicleDetailMock` imported directly by 5 components — the entire mock object (incl. every future field) is inlined into the browser bundle with no server/client boundary | `vehicle-overview.tsx:1`; `vehicle-specs.tsx:2`; `vehicle-equipment.tsx:2`; `vehicle-dossier.tsx:3`; `vehicle-purchase-card.tsx:6` | **Yes** |
| 41 | **LOW** | `VehicleGallery` full-size link uses `href={current.src}` — a plain `<a>` with the raw image path, relying on the mock for URL safety | `vehicle-gallery.tsx:73` | Latent |
| 42 | **LOW** | `VehicleDossier` "Download Dossier (PDF)" is a non-functional `<Button>` with no `href` — a download affordance that silently does nothing | `vehicle-dossier.tsx:28-31` | No (functional defect) |
| 43 | **LOW** | `price` is a JS `number` (float) in the mock and JSON-LD, contrary to the `numeric(14,2)` money rule; risk of drift when the DB lands | `detail-mocks.ts:42`; `page.tsx:40` | No (latent) |
| 44 | **LOW** | `vehicle-quick-actions.tsx` treats the route param as a "vehicle id" and carries a stale `TODO`; the id is not a slug | `vehicle-quick-actions.tsx:8-10,17-18,27` | No |

### Detailed findings

---

#### 36 — HIGH — Unvalidated `params.id` interpolated into `next/link` hrefs → path traversal to any same-origin route

**Locations:**
- `src/app/(public)/vehicles/[id]/page.tsx:120` — `<VehiclePurchaseCard vehicleId={params.id} />`
- `src/app/(public)/vehicles/[id]/page.tsx:133` — `<VehicleMobileConversionBar vehicleId={params.id} ... />`
- `src/features/vehicles/components/vehicle-purchase-card.tsx:70` — `href={`/vehicles/${vehicleId}/reserve`}`
- `src/features/vehicles/components/vehicle-purchase-card.tsx:77` — `href={`/vehicles/${vehicleId}/book`}`
- `src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx:61` — `href={`/vehicles/${vehicleId}/book`}`
- `src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx:72` — `href={`/vehicles/${vehicleId}/reserve`}`

**The defect.** `params.id` is the raw route segment. It is never validated, parsed, or checked against the vehicle catalogue anywhere in the request path:

```
grep -rn "params" src/features/vehicles/                          -> 0 hits (no validation helper)
grep -rn "generateStaticParams|dynamicParams" src/app/(public)/vehicles/  -> 0 hits
```

The four `href` values are built by **template-literal concatenation** with no `encodeURIComponent`.

**Verified exploit.** I server-rendered the actual `next/link` from the installed `next@14.2.x` with a malicious id:

```
node -e "ReactDOMServer.renderToStaticMarkup(<Link href={'/vehicles/'+id+'/reserve'}>x</Link>)"

"../../../admin/settings"        -> <a href="/vehicles/../../../admin/settings/reserve">x</a>
"x\" onmouseover=\"alert(1)"    -> <a href="/vehicles/x&quot; onmouseover=&quot;alert(1)/reserve">x</a>
"a b/c"                          -> <a href="/vehicles/a b/c/reserve">x</a>
"//evil.com/x"                   -> <a href="/vehicles///evil.com/x/reserve">x</a>
"javascript:alert(1)"            -> <a href="/vehicles/javascript:alert(1)/reserve">x</a>
```

Analysis of each case:

| Payload | Result | Risk |
|---|---|---|
| `x" onmouseover="alert(1)` | React HTML-escapes `"` -> `&quot;` | **Not exploitable** — no attribute injection |
| `javascript:alert(1)` | Prefix becomes `/vehicles/javascript:alert(1)/reserve` | **Not exploitable** — no JS protocol |
| `//evil.com/x` | Becomes `/vehicles///evil.com/x/reserve` | **Not exploitable** — path-absolute, not protocol-relative |
| `a b/c` | Browser encodes to `/vehicles/a%20b/c/reserve` | **Not exploitable** |
| `../../../admin/settings` | **Preserved verbatim in the `href`** | **EXPLOITABLE** |

**Why the traversal works.** The `href` is emitted with the dot-segments intact. The *browser* resolves dot-segments when it navigates, before the request is sent:

```
new URL('/vehicles/../../../admin/settings/reserve', 'https://example.com').pathname
  -> '/admin/settings/reserve'
```

So a visitor arriving at `/vehicles/..%2f..%2f..%2fadmin%2fsettings` (or the equivalent dot-segment form) sees a fully-rendered "Reserve this vehicle" page whose primary CTA button links to `/admin/settings`, and whose mobile sticky bar "Reserve"/"Book Viewing" buttons do the same. Clicking it silently navigates off the intended route.

**Why this is HIGH and not MEDIUM.** The traversal target is not limited to public pages. The repo has **16 admin routes** with **no admin layout** (`find "src/app/(admin)" -name "layout.tsx"` -> 0 results) and **no working middleware gate** — `src/middleware.ts` calls `supabase.auth.getUser()` but **discards the result** and returns `NextResponse.next()` unconditionally (`src/lib/supabase/middleware.ts:57-59`). It is a session *refresh*, not an access control. `/admin/settings`, `/admin/costing`, `/admin/payments`, `/admin/customers`, `/admin/deals` are therefore fully readable by an anonymous visitor (this is carried-forward CRITICAL Finding 4, not new). The Vehicle Detail page is a **same-origin, trusted-looking, publicly-indexable launch point** into that unauthenticated admin surface.

Note the traversal is **same-origin only** — an attacker cannot redirect a victim to an external domain through this vector, because the `//evil.com/x` case is neutralised by the `/vehicles/` prefix. The impact is therefore *unauthenticated access to same-origin routes that should be gated*, not credential phishing off-domain.

**Additional aggravating factor — the id is never validated even for shape.** The route segment is used verbatim as a "vehicle id", but the rest of the codebase treats vehicle ids as lowercase slugs: `src/hooks/use-saved-vehicles.ts:12` defines `SLUG_PATTERN = /^[a-z0-9-]{1,120}$/`, and `src/components/shared/vehicle-card.tsx:104` links with `href={`/vehicles/${vehicle.slug}`}`. The Vehicle Detail page therefore accepts ids that its own sibling features would reject — the validation convention exists in the codebase but is not applied at this boundary.

**Recommendation (frontend agent owns these files; `params.id` validation belongs at the page boundary):**
1. Validate `params.id` in `src/app/(public)/vehicles/[id]/page.tsx` against the vehicle catalogue **before** rendering, and call `notFound()` when it does not resolve. This closes Findings 36, 38 and 39 at once.
2. As a defence in depth, `encodeURIComponent(params.id)` at the four href construction sites, or — better — pass a **validated** id (resolved from the catalogue) down to `VehiclePurchaseCard` / `VehicleMobileConversionBar` instead of the raw route param.
3. Do **not** use `encodeURIComponent` as the sole fix: it encodes `/` as `%2F`, which changes routing semantics. Validation against the catalogue is the correct primary control.

---

#### 37 — MEDIUM — `dangerouslySetInnerHTML` JSON-LD not hardened against `</script>` breakout

**Location:** `src/app/(public)/vehicles/[id]/page.tsx:53-57`

```tsx
<script
  type="application/ld+json"
  // Static object serialised above; no user input reaches this markup.
  dangerouslySetInnerHTML={{ __html: vehicleJsonLd }}
/>
```

This is the **only** `dangerouslySetInnerHTML` in the entire codebase (verified: `grep -rn "dangerouslySetInnerHTML|insertAdjacentHTML|srcdoc|eval(|new Function" src/` -> 1 match). The inline comment is **accurate today**: `vehicleJsonLd` is built at module scope (lines 27-44) from `vehicleDetailMock` and `siteConfig.name`, both static constants.

**Verified breakout.** `JSON.stringify` does **not** escape `<`, `>`, `&`, or U+2028/U+2029:

```
node -e "console.log(JSON.stringify({name:'Land Rover </script><script>alert(document.cookie)</script>'}))"
  -> {"name":"Land Rover </script><script>alert(document.cookie)</script>","price":1}
  -> contains raw '</script>'? true
```

**Impact — latent, but one step closer than in the prior audit.** The moment the backend contract lands and `vehicleDetailMock` is replaced by a database row, any `title`, `description`, `trim`, or `features[]` value containing `</script>` terminates the JSON-LD block and executes arbitrary script in the page origin. The Vehicle Detail page is precisely the screen the backend will make dynamic, and its data is the most user-controllable on the site (vehicle listings are admin-authored free text).

Additionally, `JSON.stringify` output injected into an HTML `<script>` element will be corrupted by any `<`, `>`, `&`, U+2028 or U+2029 in the data, producing an invalid JSON-LD document that search engines will silently ignore — a correctness defect even when no attacker is involved.

**Recommendation:** escape `<`, `>`, `&`, U+2028, U+2029 in the serialized output before injection (or use a single reviewed JSON-LD helper). Do not rely on `JSON.stringify` alone.

---

#### 38 — MEDIUM — Every `params.id` renders the same hardcoded mock vehicle; no 404 handling

**Locations:** `src/app/(public)/vehicles/[id]/page.tsx:48-49`; `src/features/vehicles/detail-mocks.ts:31`

```tsx
export default function VehicleDetailPage({ params }: Readonly<{ params: { id: string } }>) {
  const vehicle = vehicleDetailMock;   // params.id is never used to resolve anything
```

`params.id` is read but **never used to select a vehicle**. Any path under `/vehicles/` renders the identical "2021 Land Rover Defender 110 D300 HSE" page:

- `/vehicles/anything`
- `/vehicles/this-vehicle-does-not-exist`
- `/vehicles/../../etc`

There is **no** `not-found.tsx` under `src/app/(public)/vehicles/` and **no** `notFound()` call (`find "src/app/(public)/vehicles" -name "not-found.tsx" -o -name "error.tsx"` -> 0 results).

**Security impact.** This is an **unbounded content-fabrication and SEO surface**: an attacker can create arbitrarily many distinct, indexable, full-content pages (`/vehicles/a`, `/vehicles/b`, ...) each with a unique URL, all carrying a fabricated vehicle listing, a `REF: KHS-2021-LD110` reference, and `application/ld+json` structured data advertising a specific price and mileage to search engines. Combined with Finding 36, each such page is also a traversal launch point. Crawlers will treat this as an infinite pool of near-duplicate product pages (cloaking-adjacent spam), and `sitemap.ts` (carried-forward Finding 24) does not exclude `/vehicles/`.

**Recommendation:** resolve `params.id` against the catalogue; call `notFound()` when it does not resolve; add a `not-found.tsx` for the segment.

---

#### 39 — MEDIUM — `metadata` and JSON-LD are hardcoded, not derived from the vehicle

**Locations:** `src/app/(public)/vehicles/[id]/page.tsx:20-24` (metadata), `:30` (JSON-LD `name`), `:32-34` (JSON-LD `model`, `vehicleModelDate`, `mileageFromOdometer`), `:40` (JSON-LD `price`)

```tsx
export const metadata: Metadata = {
  title: "2021 Land Rover Defender 110 D300 HSE",
  description: "Inspect the 2021 Land Rover Defender 110 D300 HSE at KHANS TRADING Ltd: ...",
};
```

The `metadata` export does not read `params` at all, so **every** `/vehicles/<id>` returns an identical `<title>`, `<meta name="description">` and Open Graph set - including for ids that do not exist (Finding 38). The JSON-LD is a hand-written literal that duplicates (rather than derives from) the mock: `model` is the hardcoded `"Defender 110 D300 HSE"` while `name` is `vehicleDetailMock.title`; `mileageFromOdometer.value` is the hardcoded `28450`; `price` is `vehicleDetailMock.price`.

**Security impact.** Two concrete problems:

1. **Canonical/duplicate content:** every id serves identical metadata. When the backend lands, this silently produces a large-scale duplicate-content and misleading-SERP problem across the entire inventory.
2. **Structured-data desynchronisation:** the JSON-LD asserts a specific price, mileage, model year and availability (`https://schema.org/InStock`) independently of the data actually rendered on the page. These two can drift apart without any error. A page could render "In Stock - Immediate Handover" while the structured data says something else, or (once dynamic) the JSON-LD would continue to advertise the mock's price for every vehicle in the catalogue - misrepresenting price to search engines and price-comparison scrapers.

**Recommendation:** derive `metadata` and the JSON-LD from the resolved vehicle; add `alternates.canonical` pointing at the vehicle's own URL.

---

#### 40 — LOW — The full mock object is inlined into the client bundle

**Locations:** `src/features/vehicles/components/vehicle-overview.tsx:1`, `vehicle-specs.tsx:2`, `vehicle-equipment.tsx:2`, `vehicle-dossier.tsx:3`, `vehicle-purchase-card.tsx:6`

Five components import `vehicleDetailMock` directly. `src/features/vehicles/components/vehicle-purchase-card.tsx:6` imports the mock into a component that embeds `VehicleFinanceOptions` and `VehicleQuickActions` - both `"use client"`. Because the mock is a module-scope object referenced by a client boundary, **every field of it is bundled into the browser JavaScript**, not just the fields the client leaf actually renders.

**Impact today: low.** The mock contains no secrets, no PII and no internal URLs - verified (see "Positive controls"). The risk is **structural**: when `detail-mocks.ts` is replaced by real vehicle data (or when a costing, customer or finance field is added to the same object), it will be inlined into the browser bundle by default, with no compiler or lint gate to stop it. This is precisely the class of defect carried forward as CRITICAL Finding 6 ("sensitive financial/customer data in client bundles").

**Recommendation:** pass only the fields a component needs as props from the server component, rather than importing the whole data module. Establish the convention now, before the mock becomes real data.

---

#### 41 — LOW — Full-size photo link uses a raw `<a href>` with the mock image path

**Location:** `src/features/vehicles/components/vehicle-gallery.tsx:72-83`

```tsx
<a href={current.src} target="_blank" rel="noopener noreferrer" aria-label="Open full size photo" ...>
```

`current.src` is the raw mock string (`/images/vehicle-detail/gallery-cover.webp`). This is **correctly** attributed with `rel="noopener noreferrer"` (verified present, line 75) - a positive control. The residual risk is that `current.src` is trusted verbatim: today all 10 values are local `/images/**` paths (verified: no `http`/`https` src anywhere in `detail-mocks.ts`), but the gallery will accept a CDN URL (`media.[DOMAIN]`, per `next.config.mjs`) once the backend lands. A `javascript:` value would be accepted without complaint by a raw `<a>`.

**Recommendation:** when the source becomes dynamic, validate the scheme against an allowlist (`https:`, or same-origin relative) before rendering.

---

#### 42 — LOW — "Download Dossier (PDF)" button has no destination and no handler

**Location:** `src/features/vehicles/components/vehicle-dossier.tsx:28-31`

```tsx
<Button type="button" className="gap-2 shrink-0">
  <Download aria-hidden="true" className="size-5" strokeWidth={1.5} />
  {dossier.action}
</Button>
```

The button has `type="button"` and no `onClick`, no `href`, no form. It is inert. The dossier content described at `detail-mocks.ts:177` includes *"original KRA Custom Entry declarations, KEBS Certificate of Conformity, UK HPI Gold clear report, and verified maintenance logs"* - documents that must, once real, live in a **private bucket with short-lived signed URLs** (`AGENTS.md` Section 8), never at a static public path.

**Security impact (forward-looking):** the natural implementation of this affordance is a static `<a href="/documents/dossier.pdf">` or a public Storage URL. Either would publish client-supplied identity and financial documents without authentication, bypassing the private-bucket/signed-URL control the security model depends on. Recording this now, before the button is wired.

**Recommendation:** when implementing, require authentication (or a one-time token) and issue a short-lived signed URL server-side. Never a static path.

---

#### 43 — LOW — Money held as a JS float in the mock and JSON-LD

**Locations:** `src/features/vehicles/detail-mocks.ts:42` (`price: 14800000`); `src/app/(public)/vehicles/[id]/page.tsx:40` (`price: vehicleDetailMock.price`)

`AGENTS.md` Section 8 requires money to be stored as `numeric(14,2)` in Postgres with a currency code. The mock's `price` is a bare `number` and is passed straight into the JSON-LD `Offer.price`. The rendered display path is correct (`formatCurrency` in `src/lib/format.ts:1-7` uses `Intl.NumberFormat` with `maximumFractionDigits: 0`), so there is no visible rounding defect. The risk is drift: the mock establishes a `number`-typed money field that the backend contract will be tempted to mirror, rather than a decimal-string / minor-units type.

**Recommendation:** type the mock's money as the same shape the backend contract will use (decimal string or integer minor units), so the swap-in is type-safe.

---

#### 44 — LOW — `vehicle-quick-actions.tsx` treats the route param as a "vehicle id" and carries a stale TODO

**Location:** `src/features/vehicles/components/vehicle-quick-actions.tsx:8-10, 17-18, 27`

```tsx
// Sidebar utility bar (save, compare, share). Save persists per vehicle id to
// localStorage via useSavedVehicles (TODO(saved-vehicles): replace with backend
// server action persistence when features/vehicles actions land).
const { isSaved, toggleSaved } = useSavedVehicles();
const saved = isSaved(vehicleId);
```

`vehicleId` here is `params.id` - a raw route segment that is **not** a slug. `useSavedVehicles` defends against this correctly: `toggleSaved` returns early unless `isValidVehicleId(vehicleId)` passes `SLUG_PATTERN = /^[a-z0-9-]{1,120}$/` (`src/hooks/use-saved-vehicles.ts:12, 73`). So a malicious id **cannot** pollute `localStorage` - a genuine positive control, and prior Finding 35's write path is fully remediated (bounded by `MAX_SAVED_VEHICLES = 50`, `use-saved-vehicles.ts:11, 29, 76`).

The residual issue is a **semantic mismatch**: the component is named for a *vehicle id* but is handed an *arbitrary route segment*. A visitor on `/vehicles/<valid-slug>` will find the Save button silently does nothing (the id fails the slug pattern if the slug contains uppercase or `_`), and the Compare toggle is entirely local state with no persistence - a UX inconsistency, not a vulnerability.

**Recommendation:** pass the resolved vehicle slug (validated at the page boundary, per Finding 36) rather than the raw route param.

---

### Positive controls observed (Vehicle Detail deliverables)

Credit where due - verified correct and to be preserved:

- **Zero new XSS sinks.** The Vehicle Detail deliverables contain exactly one `dangerouslySetInnerHTML` (the JSON-LD block), which is the same single instance already tracked as Finding 17. No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, `new Function`, `document.write`, or `srcdoc` anywhere in the scope.
- **Zero secrets, tokens or keys.** No API key, bearer token, password, private key, `sk_live`, `ghp_`, `AIza`, `eyJ...` JWT or `SUPABASE_*` reference in any deliverable. A broad secret-pattern grep over the scope returned only 3 false positives on the substring "token"/"tokenised" in unrelated comments (`vehicle-filter-sidebar.tsx:27-28`, `vehicles/loading.tsx:2`).
- **Zero `process.env` / `NEXT_PUBLIC_*` reads** in any deliverable - no environment access from the public screen.
- **Every `target="_blank"` anchor in the scope carries `rel="noopener noreferrer"`:** `vehicle-gallery.tsx:74-75`, `vehicle-purchase-card.tsx:88-89`, `vehicle-card.tsx:114-115` (the latter two are `siteConfig.links.whatsapp`). A repo-wide AST-style scan of every `<a>` tag in `src/` found **42** anchors with `target="_blank"` and **0** missing `noopener`. *(Note: this corrects carried-forward Finding 16, which reported "44 matches, 0 with noopener" - that count came from a same-line `grep` that could not see the `rel` attribute on the following line. Finding 16 should be treated as resolved.)*
- **All external contact links are sourced from `src/config/site.ts`** - `vehicle-purchase-card.tsx:87` (`siteConfig.links.whatsapp`) and `:96` (`siteConfig.links.phone`). No hardcoded phone numbers, no `wa.me` literal in the deliverables, no invented business data. The placeholders `[PHONE]`, `[WHATSAPP]`, `[ADDRESS]` remain intact (`site.ts:4-8`).
- **No internal URL or internal hostname leakage.** The only absolute URLs in the scope are the two public `https://schema.org` constants (`page.tsx:28, 41`). No `localhost`, no RFC-1918 address, no `supabase.co`, `vercel.app`, `.internal`, `.local`, or absolute filesystem path in any deliverable or in `detail-mocks.ts`.
- **No PII in the mock data.** A PII-pattern grep over `detail-mocks.ts` (long digit runs, `+254`/`07...` phone patterns, email addresses) returned **0 matches**. The only partially identifying string is the **deliberately masked** chassis number `SALWR2V48MA****** [Provided]` (`detail-mocks.ts:131`). (For contrast, the admin mocks expose two unmasked VINs - `src/features/admin/mocks.ts:1347` and `:1511` - which is carried-forward Finding 25, outside this scope.)
- **No image metadata leakage.** All 10 files in `public/images/vehicle-detail/` were scanned with `strings` for EXIF/XMP, internal hostnames, absolute filesystem paths and CDN origins -> **0 matches** in every file. The images are clean WebP with no embedded provenance.
- **All image sources are local and relative.** Every one of the 10 `src` values in `detail-mocks.ts` is a `/images/vehicle-detail/*.webp` path; no absolute `http(s)://` image source, so no `next/image` remote-loader SSRF or third-party tracking pixel. `next.config.mjs` declares only `images.remotePatterns` for the future `media.[DOMAIN]` Cloudflare R2 origin, and no `dangerouslyAllowSVG` / `unoptimized`.
- **`localStorage` write path is properly hardened.** `use-saved-vehicles.ts` validates every id against `SLUG_PATTERN` (`:12, 27`), caps the list at `MAX_SAVED_VEHICLES = 50` (`:11, 29, 76`), type-narrows `JSON.parse` output to `string[]` and rejects non-array payloads (`:23-24`), and wraps all storage access in `try/catch` for private-browsing and quota failures. **Prior Finding 35 is RESOLVED.**
- **No server/client boundary crossing.** None of the `"use client"` leaves (`vehicle-gallery`, `vehicle-finance-options`, `vehicle-quick-actions`, `vehicle-mobile-conversion-bar`) imports from `src/lib/supabase/**` or `src/server/**`. The Supabase service-role key cannot reach the browser bundle through these files.
- **No form, no server action, no route handler, no auth surface** in the Vehicle Detail deliverables - consistent with the stated task boundary. The Reserve and Book sub-routes (`src/app/(public)/vehicles/[id]/reserve/page.tsx`, `.../book/page.tsx`) are static presentational screens that ignore their own `params` entirely.
- **No raw SQL, no `supabase.rpc()` with interpolated arguments, no `console.log`/`console.error`** anywhere in the scope - so no log-based PII or secret leakage.
- **No `any`, no `@ts-ignore`, no `@ts-expect-error`** in the deliverables.
- **`navigator.clipboard.writeText(window.location.href)`** (`vehicle-quick-actions.tsx:24`) copies the current URL only - no data exfiltration, no external call.
- **The `"use client"` boundary is correctly minimal.** `vehicle-overview`, `vehicle-specs`, `vehicle-equipment` and `vehicle-dossier` are server components with no `"use client"` directive.

### Carried-forward findings re-verified in this session

| Prior finding | Status in this session | Evidence |
|---|---|---|
| **17** - `dangerouslySetInnerHTML` JSON-LD without escaping | **STILL OPEN** -> restated as **Finding 37**; line moved from `:55` to `:56` | grep confirms the single sink; `JSON.stringify` breakout reproduced |
| **16** - "44 `target="_blank"` anchors, 0 with `noopener`" | **RESOLVED / was a false positive** | AST-style scan: **42** anchors with `target="_blank"`, **0** missing `noopener`. The prior same-line grep could not see the `rel` attribute on the next line |
| **35** - unbounded, unvalidated `localStorage` saved-id list | **RESOLVED** | `MAX_SAVED_VEHICLES = 50` + `SLUG_PATTERN` validation on both read and write paths |
| **4** - all `/admin/*` routes unauthenticated | **STILL OPEN** (CRITICAL) - and now directly reachable via Finding 36 | `find "src/app/(admin)" -name "layout.tsx"` -> 0; `src/middleware.ts` discards the `getUser()` result |
| **6** - sensitive data in client bundles | **STILL OPEN** (CRITICAL) - structurally aggravated by Finding 40 | mock imported wholesale across a client boundary |
| **1-3, 15** - Next.js runtime advisories | **STILL OPEN** | `pnpm audit --prod` -> **31 vulnerabilities: 3 critical, 12 high, 14 moderate, 2 low** |

### IDOR assessment — Vehicle Detail

**No exploitable IDOR in the current code, but the page is one backend commit away from one.**

| Route | ID source | Object lookup | Verdict |
|---|---|---|---|
| `/vehicles/[id]` | `params.id` (route segment) | **None** - `vehicleDetailMock` is a static constant; `params.id` is used only for `next/link` hrefs and the localStorage save id | **No IDOR today** (no object is resolved from the id). Becomes an IDOR the moment a DB lookup lands without an authorisation check. See Finding 36 for the path-traversal risk that *already* exists |
| `/vehicles/[id]/reserve` | none used | static `reserveVehicleSummary` mock | No IDOR |
| `/vehicles/[id]/book` | none used | static `bookingVehicleSummary` mock | No IDOR |

**Forward-looking requirements for the backend handoff (when `features/vehicles/queries.ts` lands):**

1. The vehicle lookup must be scoped to **published** vehicles. `AGENTS.md` Section 8 requires anonymous access to read published vehicles only; a draft, unpublished, or archived vehicle must not be reachable via its id on the public route.
2. `params.id` must be validated at the page boundary **before** it is used to build any href, and an unresolvable id must produce `notFound()` - not a silent render of the default vehicle (Finding 38).
3. The public Vehicle Detail query must **not** join costing, profit, supplier, cost-item or shipment-cost tables. `DESIGN.md` Section 7.4 makes costing/profit invisible to the public and to `sales`, and `AGENTS.md` Section 8 requires that to be enforced by **RLS, not by the UI**. A single over-broad `select` is enough to leak it - the enforcement point is the RLS policy on the costing tables, not the component.
4. Any real vehicle data must not be added to `detail-mocks.ts` in a form that a `"use client"` component imports (Finding 40) - that is a bundle-level leak, not an RLS-level one, and RLS will not catch it.

### Remediation priority for the Vehicle Detail deliverables

**Before the backend contract lands (do now - cheap, and it closes three findings at once):**

1. Validate `params.id` in `src/app/(public)/vehicles/[id]/page.tsx` against the vehicle catalogue; `notFound()` on no match; add `not-found.tsx` for the segment. -> closes **36**, **38**, and the root cause of **39**.
2. Derive `metadata` (and `alternates.canonical`) and the JSON-LD from the resolved vehicle instead of the hardcoded literal at `page.tsx:20-24`. -> closes **39**.
3. Escape `<`, `>`, `&`, U+2028, U+2029 in the JSON-LD serialization, or route it through one reviewed helper. -> closes **37**.

**With the backend contract:**

4. Pass a validated slug down to `VehiclePurchaseCard` / `VehicleMobileConversionBar` / `VehicleQuickActions`; do not thread the raw route param. -> closes the remainder of **36** and **44**.
5. Pass only the fields each component needs as props; do not import the data module into a client boundary. -> closes **40**.
6. Implement the dossier download against a **private bucket with a short-lived signed URL**, behind authentication. -> closes **42**.
7. Type money as decimal string / minor units in the mock so it matches the `numeric(14,2)` contract. -> closes **43**.

**Repo-wide, carried forward (not introduced here):**

8. Add an admin layout with `await requireAuth()` and per-page `requireRole()`; make `src/middleware.ts` actually enforce it rather than refresh the session. -> closes carried-forward **4** and removes the high-value target that Finding 36 points at.
9. Add an ESLint rule (`react/jsx-no-target-blank`) so new `target="_blank"` anchors always carry `rel="noopener noreferrer"`, and retire Finding 16 as a false positive.

### Verification notes

Commands run in this session, with real results:

- `grep -rn "dangerouslySetInnerHTML|innerHTML|outerHTML|eval(|new Function|document.write|insertAdjacentHTML|srcdoc" src/features/vehicles/ "src/app/(public)/vehicles/"` -> **1 match** (`page.tsx:56`).
- `grep -rn "dangerouslySetInnerHTML|insertAdjacentHTML|srcdoc|eval(|new Function" src/` -> **1 match** repo-wide.
- Broad secret-pattern grep over `src/features/vehicles/` and `src/app/(public)/vehicles/` -> **3 matches, all false positives** on the substring "token"/"tokenised" in unrelated comments.
- `grep -rn "process\.env|NEXT_PUBLIC" src/features/vehicles/ "src/app/(public)/vehicles/"` -> **0 matches**.
- Internal-URL/hostname grep (http(s), localhost, RFC-1918, `.internal`, `.local`, `supabase.co`, `vercel.app`, `ngrok`) across all 11 deliverables -> **2 matches**, both `https://schema.org` (`page.tsx:28, 41`).
- Python AST-style scan of every `<a>` tag in `src/` for `target="_blank"` without `noopener` -> **42** anchors, **0** missing.
- `node -e "ReactDOMServer.renderToStaticMarkup(<Link href={'/vehicles/'+id+'/reserve'}>x</Link>)"` against 5 payloads -> attribute injection **blocked** (`"` -> `&quot;`); `javascript:` **neutralised**; `//evil.com/x` **neutralised**; `../../../admin/settings` **preserved verbatim**.
- `node -e "new URL('/vehicles/../../../admin/settings/reserve','https://example.com').pathname"` -> `/admin/settings/reserve` - confirms the browser-normalised traversal.
- `node -e "JSON.stringify({name:'</script><script>alert(1)</script>'})"` -> raw `</script>` present in output (`true`) - confirms the JSON-LD breakout is unguarded.
- `grep -rn "params" src/features/vehicles/` -> **0 hits** - no id validation anywhere in the feature.
- `grep -rn "generateStaticParams|dynamicParams|export const dynamic|export const revalidate" "src/app/(public)/vehicles/"` -> **0 hits**.
- `find "src/app/(public)/vehicles" -name "not-found.tsx" -o -name "error.tsx"` -> **0 results**.
- `find "src/app/(admin)" -name "layout.tsx"` -> **0 results** (16 admin `page.tsx` files exist).
- `cat src/middleware.ts` + `cat src/lib/supabase/middleware.ts` -> `await supabase.auth.getUser()` result discarded; `NextResponse.next()` returned unconditionally.
- `find "src/app/(public)/vehicles" -type f` -> `page.tsx`, `loading.tsx`, `book/page.tsx`, `reserve/page.tsx`.
- Image-src extraction from `detail-mocks.ts` -> **10** local `/images/vehicle-detail/*.webp` paths; `src: "http..."` -> **0 matches**.
- `strings` scan of all **10** files in `public/images/vehicle-detail/` for EXIF/XMP, internal hostnames, absolute paths, CDN origins -> **0 matches** in every file.
- PII-pattern grep over `detail-mocks.ts` -> **0 matches**; VIN present only in masked form (`SALWR2V48MA****** [Provided]`, `:131`).
- `grep -n "MAX_SAVED_VEHICLES|SLUG_PATTERN" src/hooks/use-saved-vehicles.ts` -> `:11` (cap = 50), `:12` (pattern), `:29`, `:76` (enforced) - prior Finding 35 confirmed **resolved**.
- `pnpm audit --prod` -> **31 vulnerabilities found - 2 low, 14 moderate, 12 high, 3 critical**.
- `git status --short` -> 15 entries, all pre-existing modifications by concurrent agents; **the assessor modified no source file** (this report is the only write).

### Verdict

**CONDITIONAL PASS — the Vehicle Detail screen introduces no critical secret leak, no exploitable XSS, and no injection sink, but it must not ship with unvalidated route parameters.**

The deliverables are, on the whole, a clean presentational screen: no secrets, no PII, no internal URLs, no unsafe image metadata, no form or auth surface, correctly attributed external links, a properly bounded and validated `localStorage` path, and a single `dangerouslySetInnerHTML` that is accurate today. The one XSS sink is real but latent.

The one finding that must be fixed before this screen is merged is **Finding 36 (HIGH)**: `params.id` is read from the URL, never validated, and concatenated into four `next/link` hrefs. The browser's own dot-segment normalisation turns `/vehicles/../../../admin/settings/reserve` into `/admin/settings/reserve`, so a crafted Vehicle Detail URL becomes a same-origin launch point into the currently **unauthenticated** admin surface (carried-forward CRITICAL Finding 4). The attacker's route is same-origin only - external redirect and script injection are both blocked by React's attribute escaping and the path prefix - so this is an access-control problem, not a phishing or RCE primitive.

Findings 36, 38 and 39 all share a single root cause and a single fix: **resolve `params.id` against the vehicle catalogue at the page boundary, and derive the page's metadata, JSON-LD and hrefs from that resolved vehicle.** That single change closes the HIGH finding, removes the unbounded fake-content surface, and fixes the duplicated-metadata problem that would otherwise hit every vehicle in the catalogue the day the backend lands.

Findings 37, 40, 41, 42, 43 and 44 are MEDIUM/LOW and should be addressed in the same pass or as part of the backend handoff - none is independently exploitable in the current code, but 37, 40 and 42 each become exploitable *by construction* the moment real data, a real dossier, or a real CDN URL replaces the mock, and none of them will be caught by a compiler or by RLS.

### Verification 2026-12-01 — Findings 36 & 37

Re-verification pass (single round) against the current contents of `src/app/(public)/vehicles/[id]/page.tsx` after the frontend agent's fixes. Only Findings 36 and 37 were in scope; no other files were edited other than this report.

| Finding | Severity | Status | Evidence |
|---|---|---|---|
| **36** - unvalidated `params.id` in `next/link` hrefs | HIGH | **RESOLVED** | `page.tsx:33` (schema), `:61-63` (parse + 404), `:127,136,149` (validated id threaded) |
| **37** - JSON-LD `dangerouslySetInnerHTML` unescaped `<` | MEDIUM | **RESOLVED** | `page.tsx:36-55` (escape at `:55`), `:68-72` (sink) |

**Finding 36 - RESOLVED.** The route boundary is now validated before the id is used:

- `src/app/(public)/vehicles/[id]/page.tsx:33` - `const vehicleIdSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);`
- `src/app/(public)/vehicles/[id]/page.tsx:61-63` - `safeParse(params.id)`; `if (!parsedId.success) notFound();`; `const vehicleId = parsedId.data;`
- `src/app/(public)/vehicles/[id]/page.tsx:127,136,149` - only the validated `vehicleId` is passed to `VehicleGallery`, `VehiclePurchaseCard` and `VehicleMobileConversionBar`.

Verified the regex rejects every payload class from the original finding: `../../../admin/settings`, `..%2f..%2fadmin`, `a/b`, `a.b`, `UPPER`, `a_b`, `x".onmouseover="alert(1)`, `javascript:alert(1)`, `//evil.com/x` and `""` are all **BLOCKED**; only lowercase-hyphen slugs within 1-120 chars pass. The dot-segment traversal that drove the original HIGH finding can therefore no longer reach any `href` construction site - `notFound()` fires first. `grep -n "params.id" src/app/(public)/vehicles/[id]/page.tsx` returns exactly one hit (`:61`, the `safeParse` call itself); no raw `params.id` reaches a component.

`notFound()` is typed `never` (`node_modules/next/dist/client/components/not-found.d.ts:19`), so `parsedId.data` narrows to `string` after `:62` - confirmed by `pnpm typecheck` (clean, no output).

**Finding 37 - RESOLVED.** `src/app/(public)/vehicles/[id]/page.tsx:36-55` now escapes every `<` in the serialised JSON, with the intent documented inline at `:53-54` and the escape applied at `:55`:

```
}).replace(/</g, "\\u003c");
```

Verified by executing the exact source expression against a hostile title (`Land Rover </script><script>alert(document.cookie)</script>`), driven from the file's own bytes rather than a re-typed literal:

```
replacement runtime value: "\\u003c"  len=6
SERIALISED: {"name":"Land Rover \\u003c/script>\\u003cscript>alert(document.cookie)\\u003c/script>"}
raw </script> present?      false
ANY raw < present?        false
index of literal </script in body: -1   (element CANNOT be closed early)
JSON.parse OK -> name = Land Rover </script><script>alert(document.cookie)</script>
```

Three properties confirmed: (a) the replacement literal's runtime value is the 6-character sequence backslash-`u003c`, so **no raw `<` survives** in the script body; (b) because an HTML `<script>` element is parsed as raw text and terminates only on a literal `</script`, and that sequence no longer occurs, the element **cannot be closed early** - the breakout is impossible; (c) `<` is a valid JSON escape for `<`, so `JSON.parse` still succeeds and the JSON-LD consumer still receives the original title. The fix is correct and does not corrupt the structured data.

**New issues introduced by the changes - none found.** The changes were checked for regressions:

- **XSS sink count unchanged:** `grep -rn "dangerouslySetInnerHTML" src/` returns exactly **one** hit, still `page.tsx:71`. No new `innerHTML` / `eval` / `new Function` / `insertAdjacentHTML` anywhere in `src/`.
- **No new secret exposure:** a secret-pattern grep over `page.tsx` and the four client leaves returns **NONE**. No `process.env` or `NEXT_PUBLIC_*` read was introduced.
- **`rel="noopener noreferrer"` intact:** `vehicle-gallery.tsx:86-87` still carries both attributes on the `target="_blank"` full-size link.
- **`useToast()` has a provider:** the gallery newly calls `useToast()` (`vehicle-gallery.tsx:35`), whose implementation **throws** if no provider exists (`toast-provider.tsx:38-40`). `ToastProvider` is mounted in `src/app/(public)/layout.tsx:17`, which wraps the Vehicle Detail route, so the context resolves. No runtime break.
- **Type safety of the new prop:** `vehicleId` is `string` on all four consuming components (`vehicle-gallery.tsx:19`, `vehicle-purchase-card.tsx:14`, `vehicle-mobile-conversion-bar.tsx:16`, `vehicle-quick-actions.tsx:14`); the gallery's new `vehicleId` prop is a strict addition and does not alter its existing props.

**Verification commands run in this session, with real results:**

- `pnpm typecheck` -> clean, no output.
- `pnpm lint` -> "No ESLint warnings or errors".
- `pnpm build` -> **succeeds**; `/vehicles/[id]` is emitted as a dynamic route (6.55 kB) and the compiled server chunk contains the slug-regex validation, the `notFound()` call and the `u003c` escape, with **no** raw `</script>` breakout.
- An initial build run failed at the trace-collection step on a stale `.next/server/pages/_app.js.nft.json` artifact (leftover Pages Router output from an earlier build, in a repo that uses only the App Router). Clearing `.next` and rebuilding resolved it, confirming the failure was environmental and unrelated to this scope.

**Residual items, unchanged and out of scope for this round:**

| Item | Severity | Status | Ownership |
|---|---|---|---|
| **38** - every `params.id` still renders the same hardcoded mock vehicle (no catalogue lookup) | MEDIUM | **Still open, substantially mitigated.** `page.tsx:64` still assigns `const vehicle = vehicleDetailMock;` regardless of the (now validated) id. The validation fix means unknown or malformed ids 404 instead of rendering fake content, so the unbounded fake-content surface is largely closed - but a *valid-format* slug that does not exist in the catalogue still renders the mock. | **In scope (frontend)** - needs a catalogue lookup once the backend contract lands; cannot be fully closed while only mock data exists. |
| **39** - `metadata` and the JSON-LD `model` / `vehicleModelDate` / `mileageFromOdometer` remain hardcoded | MEDIUM | **Still open.** `page.tsx:22-26` (metadata), `:41-43` (JSON-LD literals). Note the JSON-LD `name` at `:39` *is* derived from `vehicleDetailMock.title`; the remaining literals are the three fields above. | **In scope (frontend)** for the metadata block; the JSON-LD literals become correctly derived once `detail-mocks.ts` is replaced by real data - that file is **out of scope (backend)** (`src/features/vehicles/detail-mocks.ts`, owned by the backend contract work). |
| **40** - `vehicleDetailMock` imported wholesale across the client boundary | LOW | **Still open.** `vehicle-overview.tsx:1`, `vehicle-specs.tsx:2`, `vehicle-equipment.tsx:2`, `vehicle-dossier.tsx:3`, `vehicle-purchase-card.tsx:6`. | **In scope (frontend)** |
| **41** - `href={current.src}` trusts the image path verbatim | LOW | **Still open.** `vehicle-gallery.tsx:84`. All 10 current values are local `/images/**` paths. | **In scope (frontend)** |
| **42** - "Download Dossier (PDF)" button is inert; no signed-URL design | LOW | **Still open.** `vehicle-dossier.tsx:28-31`. | **In scope (frontend)** for the affordance; **out of scope (backend)** for the private-bucket / short-lived signed-URL mechanism it will need. |
| **43** - money typed as a JS float | LOW | **Still open.** `detail-mocks.ts:42`; `page.tsx:48`. | **Out of scope (backend)** - the type must match the `numeric(14,2)` contract the backend defines. |
| **44** - route param used as a "vehicle id" | LOW | **Effectively resolved.** `useSavedVehicles` already enforced `SLUG_PATTERN` on the write path (`use-saved-vehicles.ts:12, 73`); the page-level schema now applies the same rule upstream, so the id reaching `vehicle-quick-actions.tsx:17` is a validated slug. The stale TODO comment at `vehicle-quick-actions.tsx:8-10` remains. | **In scope (frontend)** for the comment only. |
| **4** - all `/admin/*` routes unauthenticated | CRITICAL | **Still open** (carried forward). | **Out of scope (backend)** - requires `src/app/(admin)/admin/layout.tsx` with `await requireAuth()` and an enforcing `src/middleware.ts`. |
