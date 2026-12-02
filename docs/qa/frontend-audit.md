# Frontend QA Audit Log
Date: 2026-11-29
Rules source: `AGENTS.md` and repository-root `DESIGN.md` were read; `docs/design/DESIGN.md` is not present.

---

## Phase 3d staff login UI — 2026-12-01 (commit `55e7069`)

Read-only audit of "Phase 3d: Build staff login UI from backend handoff": `src/app/(staff)/[...staffPath]/page.tsx` (NEW), `src/components/shared/pin-form.tsx` (NEW), `src/components/shared/{login-form.tsx, login-state.ts, login-actions.ts}` (MOVED verbatim from `src/app/(admin)/admin/login/`), `src/components/layout/admin-shell.tsx` (logout href), `docs/TASKS.md` (NEEDS-BACKEND entry). Cross-checked against `src/server/security/staff-gate.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts`, `src/components/ui/button.tsx`, `src/components/shared/password-input.tsx`, `tailwind.config.ts`, root `layout.tsx` / `not-found.tsx`. No source files were modified by this auditor.

### Verdict

**PASS WITH FINDINGS.** No CRITICAL or HIGH issues. 1 MEDIUM (architecture/handoff deviation — auth server action and forms homed in `components/shared/`) and 4 LOW plus 3 INFO. All seven requested checks pass (tokens, a11y, visual identity, routing, imports/dead code, comments, scope boundaries). Verified green: `pnpm typecheck`, `pnpm lint`, `pnpm build` (exit 0), `pnpm test --run` (24/24).

### Findings

| # | Severity | File | Line(s) | Rule Violated | Description | Status |
|---|----------|------|---------|---------------|-------------|--------|
| 1 | MEDIUM | src/components/shared/login-actions.ts (also login-form.tsx, login-state.ts, pin-form.tsx) | whole files | AGENTS.md §5 (feature-first; `components/shared` stays domain-agnostic) / §11 handoff fidelity / §5 DECISIONS entry | The backend NEEDS-FRONTEND handoff (`docs/TASKS.md:23`) specified moving the three login files to `src/app/(staff)/staff-login/`; they instead landed in `src/components/shared/`. A Supabase credential sign-in **server action** and the staff PIN form are auth-domain code — §5 puts those in `src/features/<name>/actions.ts` (a prior backend-audit row already flagged this action's location as MEDIUM, and no `docs/DECISIONS.md` entry records the new pattern). No runtime break: single import site (`page.tsx:11`), typecheck/lint/build green. Decide: move to a `features/auth/` home or record the shared-folder pattern in `docs/DECISIONS.md`. | OPEN |
| 2 | LOW | src/components/shared/pin-form.tsx | 62 | UX / correctness (input semantics) | `inputMode="numeric"` presupposes an all-digit PIN, but `staff-gate.ts:14,46` enforces only a 6+ character minimum (any characters) and the `.env.example` placeholder is alphanumeric (`your-6-to-64-character-pin`). On a phone, a PIN containing letters cannot be typed without switching keyboards. Drop `inputMode`, or state "digits only" in the env docs (owner-edited file). | OPEN |
| 3 | LOW | src/components/shared/pin-form.tsx | 33 (with page.tsx 55) | Accessibility (focus management) | On a successful PIN, `router.refresh()` unmounts the focused submit button, so keyboard focus falls back to `<body>` when the `LoginForm` mounts; the email input receives no focus. Move focus to the `h1` or email field after the swap. (Errors are correctly announced via `role="alert"`, so this is the only focus gap.) | OPEN |
| 4 | LOW (pre-existing, carried verbatim) | src/app/(staff)/[...staffPath]/page.tsx | 64; 38 | AGENTS.md §2.4 (no stale facts) / DESIGN.md §1 (logo assets) | Footer hard-codes "© 2025 KHANS TRADING Ltd" (it is 2026) and the logo is `/brand/logo-black.png` rather than DESIGN §1's tight variant — both identical to the old login page, neither introduced by this commit. The black tight asset is already tracked under Active Issues. | OPEN (pre-existing) |
| 5 | INFO | src/app/(staff)/[...staffPath]/page.tsx | 25–32 | Behaviour / routing cost | The catch-all now runs `headers()` + `cookies()` + HMAC verify for **every** unmatched URL before `notFound()`, and unmatched `/api/*` paths render the HTML 404 page instead of a JSON 404. Cheap (a missing/short PIN short-circuits in `gateKey()`) and inherent to the hidden-route pattern; noting the changed 404 behaviour only. | OPEN (accepted pattern) |
| 6 | INFO | src/components/shared/login-form.tsx vs pin-form.tsx | login-form 10–13; pin-form 9–12 | AGENTS.md §7 (DRY after the third repetition) | `inputClasses` / `labelClasses` are duplicated in both forms — two copies, below the §7 threshold; extract when a third form appears. Duplication guarantees the two forms look identical (check 3), which is a plus here. | OPEN (watch) |
| 7 | INFO (pre-existing comment, not touched by this commit) | src/components/layout/admin-shell.tsx | 27–28 | Comment accuracy (AGENTS.md §7) | "the (admin) layout will adopt it when the authenticated admin routes land" — the 16 admin routes have landed and all import `AdminShell` directly; no `(admin)/layout.tsx` exists. Comment predates this commit (this commit changed only lines 24 and 124). | OPEN (pre-existing) |

### The seven requested checks

1. **Design tokens — PASS.** Zero arbitrary Tailwind values (`w-[…]`, `text-[#…]`) and zero hard-coded hex in all changed files (grep). Every class resolves to the token set: `text-eyebrow` (`tailwind.config.ts:35`), `text-h2` / `lg:text-h2-lg` (`:26-27`), `font-heading` / `font-body`, `bg-ivory`, `border-stone`, `bg-white`, `text-slate` / `text-mist` / `text-champagne-dark`, `bg-danger/10`, `rounded-sm/md`, `shadow-md`, `h-10 sm:h-12` logo, `h-11 lg:h-12` buttons. Spacing (`py-12`, `mt-8`, `p-6`, `gap-6`, `pr-12`) sits on the DESIGN §3.3 4px scale. Because the login form/state files moved byte-for-byte and every page `className` is byte-identical to the old login page (diff below), consistency with the existing design system holds by construction.

2. **Semantic HTML / a11y — PASS.** Single `<h1>` (`page.tsx:47`), the only heading on the screen. Both forms: visible `<label htmlFor>` bound to the input id — `login-form.tsx:59`/`80` (`PasswordInput` renders `id` at `password-input.tsx:22`), `pin-form.tsx:54` (`id="staff-gate-pin"`); `role="alert"` error boxes (`login-form.tsx:44`, `pin-form.tsx:48`) with text (not colour alone) in `text-danger` on `bg-danger/10`; `aria-hidden` decorative icons at `strokeWidth={1.5}`; password toggle is an `<button type="button">` with `aria-label` and `size-11`. Focus visibility: inputs carry `focus-visible:outline-2 … focus-visible:outline-ink` and the global ring `tailwind.config.ts:84-87` covers anchors/buttons. Touch targets: Button default `h-11 lg:h-12` (44/48px), toggle `size-11` (44px), inputs `h-12` (48px) — all ≥44px. Page keeps `robots: { index: false, follow: false }`. Server Component page with three client leaves (`PinForm`, `LoginForm`, `PasswordInput`) — §7 boundary intact.

3. **Visual identity — PASS (byte-level proof).** `git show 55e7069^:<old path>` vs current file: `login-form.tsx` differs **only** in the two import specifiers (`'./actions'`→`'./login-actions'`, `'./state'`→`'./login-state'`); `state.ts` → `login-state.ts` is 100% identical (empty diff); `actions.ts` differs only in the `./login-state` type import. For the page: every `className` string is byte-identical to the old `admin/login/page.tsx`; the only render-visible change is the intended conditional gate copy (`'Staff access'` + `'Enter the staff access PIN to continue.'` before verification → the original `'Sign in to your dashboard'` + `'Access inventory, sales pipeline, and dealership operations.'` verbatim after), plus metadata title `Admin Login`→`Staff Access` (not in-page), one removed DESIGN comment, and whitespace-only JSX reformatting (`{' '}` collapse renders identically). **The verified state shows exactly the old screen.**

4. **Routing — PASS.** `pnpm build` exit 0; route table lists `ƒ /[...staffPath]` (3.81 kB), `ƒ /_not-found`, and every static route — no "parallel pages resolve to the same path" errors, i.e. Next.js 14.2.35 accepts a route group + root catch-all alongside `(public)`/`(admin)`. Why it is safe: (a) route groups are URL-transparent and a `[...x]` catch-all requires ≥1 segment, so `/` still resolves to `(public)/page.tsx`; (b) statically-defined routes (`/vehicles`, `/admin/*`, `/api/staff-gate`, `/robots.txt`…) always outrank the dynamic catch-all; (c) the deleted `/admin/login` is 404'd by middleware first (`src/lib/supabase/middleware.ts:46-48`) and — even without middleware — is matched by the catch-all, which calls `notFound()` for any path ≠ `staffLoginPath()` (`page.tsx:25-27`) → the root `src/app/not-found.tsx` renders (no `(staff)`-level boundary needed); (d) no `(staff)/layout.tsx` is required — the root layout (`src/app/layout.tsx:40-50`) applies. Note the handoff's path agreement: `.env.local` is said to set `/staff/login` (`docs/TASKS.md:12`) while the code default is `/staff-access`; `staffLoginPath()` reads the env on both sides (page, middleware, guards, API route), so the pieces follow the same source of truth.

5. **Imports / dead code — PASS.** Repo-wide grep: **zero** code references to `src/app/(admin)/admin/login/*` remain (only historical mentions in `docs/API.md`, `docs/TASKS.md`, `backend-audit.md`, `Edits.md`); the directory itself is gone (glob over `src/app/**/*.tsx`). No file imports `'./state'` or `'./actions'` from the old location — `login-form.tsx:7-8` and `login-actions.ts:6` all resolve to `./login-actions` / `./login-state`; `password-input.tsx` has exactly one importer (`login-form.tsx:6`); `LoginForm` exactly one (`page.tsx:11`); `PinForm` exactly one. `admin-shell.tsx`'s new import stays server-side (the file has no `"use client"` and none of the 16 admin pages importing `AdminShell` are client components), so `staff-gate` never enters a client bundle. `signInAction` still redirects to the existing `/admin/dashboard`. `docs/TASKS.md` NEEDS-BACKEND entry is accurate: `_auth.ts:35` really is `redirect('/admin/login')`, and `middleware.ts:46-48` really 404s that path.

6. **Comment accuracy — PASS with one note.** `page.tsx:29-30` ("the middleware stamps the client IP … never trust a client-supplied value") matches `middleware.ts:34-38` + `51-54` exactly — the header is overwritten server-side and only stamped on the login path, which is the only path this page renders for. `login-state.ts:1-2` states the correct reason for the split (`'use server'` modules may export only async functions — the bug backend-audit logged as CRITICAL). `pin-form.tsx` carries no comments. The old page's DESIGN §8 comment was dropped in the rewrite (the new page still renders that spec's layout; carrying a DESIGN reference over would be optional). The stale `admin-shell` comment is logged as INFO #7 (pre-existing).

7. **Out of scope for the frontend agent (noted, not counted as frontend faults):**
   - `src/app/(admin)/admin/_auth.ts:35` still redirects to `/admin/login` — correctly handed off as NEEDS-BACKEND in `docs/TASKS.md:6-12` by this commit; until fixed, only the middleware redirect (`guards`/`middleware` → `staffLoginPath()`) is live, and the page-level fallback would land on a 404. The stated reason for not editing it (file-level sandbox denial) matches what the handoff records; note AGENTS §4 would otherwise place `src/app` pages in the frontend lane, so this is a tooling blockage, correctly documented rather than silently skipped.
   - `src/server/security/staff-gate.ts` lacks `import 'server-only'` despite living in `src/server/**` (AGENTS §5) — it is now imported by frontend `admin-shell.tsx:24`, so a future `"use client"` on any importer would silently bundle the gate code and read `STAFF_LOGIN_PATH` as `undefined` in the browser. Backend-owned file; recommend the `server-only` import as a handoff item.
   - `docs/API.md:66-68` still says `signInAction` lives at `src/app/(admin)/admin/login/actions.ts` "(to be re-homed to the staff login folder)" — stale after this move; `docs/API.md` is backend-owned (AGENTS §14) → backend doc update needed.
   - `.env.example` contains **no** `STAFF_LOGIN_PATH` / `STAFF_GATE_PIN` names (grep, names only) — already flagged in `docs/TASKS.md:27` as an owner-edited file.
   - `DESIGN.md:408` (Screen A) still specifies `/admin/login`; the hidden-path divergence is owner-level (AGENTS §19) and already documented in TASKS/API.md.
   - Admin logout stays a plain `<Link>` (`admin-shell.tsx:123-124`) navigating to the staff path instead of calling `signOut()` — pre-existing, explicitly called out in the handoff itself (`docs/TASKS.md:23`, "better: a real signOut action — pre-existing finding").

### Verification

- `pnpm typecheck` ✔ clean (`tsc --noEmit`).
- `pnpm lint` ✔ "No ESLint warnings or errors".
- `pnpm build` ✔ exit 0 — "Compiled successfully", 31/31 static pages, route table includes `ƒ /[...staffPath]` and `ƒ /_not-found`, Middleware 89.5 kB. **Caveat:** two earlier build attempts this session failed with `.next` ENOENT (`500.html` rename, then `pages-manifest.json` open) — cause identified as two `next build` processes of my own overlapping on the same `.next` (a lingering build PID was confirmed via `Win32_Process` and stopped); one clean run passes. Not a code defect; if the owner sees the same ENOENT, check for concurrent builds first.
- `pnpm test --run` ✔ 1 file, 24/24 tests pass (`src/server/security/security.test.ts`, backend-owned).
- Not run: `pnpm` browser/breakpoint QA at 360–1440px — visual identity was instead proven by byte-level class diffs (check 3). A quick manual pass on the hidden path (PIN → login → dashboard) in a real browser is still recommended before deploy.

---

## Active Issues
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/app/(public)/privacy-policy/page.tsx | — | Completeness | Required Privacy Policy page is missing. Severity: CRITICAL. No `/privacy` page exists either, though footer and consent links point there. | OPEN (completeness item — out of scope for code remediation) |
| src/features/home/components/hero-section.tsx | 38, 41 | Next.js Links / Routing | Internal destinations use plain `<a>`; Sell or Trade In points to missing `/sell`. | RESOLVED — `<a>` → `next/link` `<Link>`; `/sell` corrected to `/sell-or-trade`. |
| src/features/home/components/collection-panels.tsx | 31, 51-62 | Semantic HTML / Next.js Links | Collection cards use `<div>` wrappers; internal vehicle links use plain `<a>`. | RESOLVED — tile `<div>` → `<article>`; both internal `<a>` → `<Link>`. |
| src/features/home/components/sell-trade-band.tsx | 21 | Next.js Links / Routing | Plain `<a>` points to missing `/sell`. | RESOLVED — `<a>` → `<Link>`; href → `/sell-or-trade`. |
| src/components/layout/site-header.tsx | 98, 113, 125 | Routing / External Links | Saved link points to `/saved` (page is `/saved-vehicles`); WhatsApp links omit required `target` and `rel`. | RESOLVED — href → `/saved-vehicles`; `target="_blank" rel="noopener noreferrer"` added to both WhatsApp anchors. |
| src/app/(admin)/admin/deals/[id]/page.tsx | 398 | Routing | Vehicle Listing link points to `/admin/vehicles/{id}`, with no matching page in the scoped route tree. | RESOLVED — href → `/vehicles/${deal.vehicle.id}` (existing public Vehicle Detail route). |
| src/features/admin/components/recent-vehicles.tsx | 15 | Routing | Inventory catalog link points to `/admin/vehicles`, with no matching page in the scoped route tree. | RESOLVED — `viewAllHref` → `/admin/inventory`. |
| src/features/admin/components/viewings-toolbar.tsx | 58 | Routing / Accessibility | `#availability` link has no matching element ID. | RESOLVED — dead anchor replaced with `<Link href="/admin/settings">` (Settings hosts viewing availability per DESIGN.md Screen F). |
| src/components/layout/mobile-nav.tsx | 110 | External Links | WhatsApp link omits required `target` and `rel`. | RESOLVED — `target="_blank" rel="noopener noreferrer"` added. |
| src/components/shared/vehicle-card.tsx | 111 | External Links | WhatsApp link omits required `target` and `rel`. | RESOLVED — `target="_blank" rel="noopener noreferrer"` added. |
| src/components/shared/whatsapp-float.tsx | 9 | External Links | WhatsApp link omits required `target` and `rel`. | RESOLVED — `target="_blank" rel="noopener noreferrer"` added. |
| src/features/contact/components/contact-details.tsx | 38, 78 | External Links / Routing | WhatsApp links omit required `target` and `rel`; “Get directions” also points to the WhatsApp URL. | RESOLVED — `target`/`rel` added; “Get directions” now points to the Google Maps query URL (pattern from booking-confirmation.tsx) with `target`/`rel`. |
| src/features/home/components/visit-us-section.tsx | 57 | External Links | WhatsApp link omits required `target` and `rel`. | RESOLVED — `target="_blank" rel="noopener noreferrer"` added. |
| src/features/admin/components/shipment-board.tsx | 186-195 | Semantic HTML | Repeated shipment cards are mapped in a plain `<div>` without list/item semantics. | RESOLVED — container `<div>` → `<ul>`, each card wrapped in `<li>`. |
| src/features/admin/components/customer-tabs.tsx | 31-35, 58-67 | Accessibility | Inactive tabs' `aria-controls` reference panel IDs absent from the DOM. | RESOLVED — all tab panels rendered with `hidden` (enquiries-tabs.tsx pattern), so every `aria-controls` target exists. |
| src/features/admin/components/payments-toolbar-tabs.tsx | 23-50 | Accessibility | Tabs have roles but no associated tabpanel or control references. | RESOLVED — `role="tablist"`/`role="tab"`/`aria-selected` replaced with `role="group"` (viewings-toolbar pattern); no tabpanels exist yet to associate. |
| src/features/compare/components/compare-controls.tsx | 52 | Design Tokens | Uses arbitrary Tailwind value `after:content-['']`. | RESOLVED — removed (redundant): Tailwind 3.4 `before:`/`after:` variants prepend `content: var(--tw-content)` with empty default (verified in node_modules/tailwindcss/src/corePlugins.js); knob renders unchanged. |
| src/features/reservation/components/reserve-form.tsx | 46-123, 149-189 | Accessibility | Nested `<label>` elements wrap the bank proof upload and finance fields. | RESOLVED — bank/finance card outer `<label>` → `<div>`; radios got `id`s with the heading row as their `<label>` (heading `<p>` → `<span>` inside it); nested upload/lender/equity labels are no longer nested. Note: card-wide click-to-select now applies to the heading row (icon + title + badge); form logic unchanged. |
| src/features/vehicles/components/vehicle-specs.tsx | 17-45 | Semantic HTML | Vehicle specifications are rendered as nested `<div>`/`<span>` elements rather than a semantic table. | RESOLVED — each column converted to `<table>/<tbody>/<tr>/<th scope="row">/<td>`; styling preserved. |
| src/app/(public)/faq/page.tsx | 130-139 | Next.js Links | Internal in-page category links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: `#faq-…` is a same-page fragment anchor, not an internal route; plain `<a>` preserves native anchor scrolling (the link rule covers internal routes and external URLs). |
| src/features/cookies/components/cookie-toc.tsx | 33-48 | Next.js Links | Internal in-page table-of-contents links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: same-page `#section` fragment anchors, not internal routes. |
| src/features/terms/components/terms-toc.tsx | 37-52 | Next.js Links | Internal in-page table-of-contents links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: same-page `#section` fragment anchors, not internal routes. |

| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/features/shared/components/hero-slideshow.tsx | 21-23, 59-63 | Design / Motion | The shared hero automatically advances slides every five seconds. DESIGN.md Section 3.4 prohibits autoplaying carousels, and Screen 1 specifies one static hero image. Hover/focus pausing does not meet the no-autoplay rule; the live region also announces every automatic slide change. | OPEN |
| src/features/about/components/about-hero.tsx:30-35; src/features/contact/components/contact-hero.tsx:31-36 | Design / Screen Specification | About and Contact now use full-bleed slideshow imagery, while DESIGN.md Screens 4 and 5 specify compact ink-background page heroes. | OPEN — re-verified 2026-11-30, still true: both heroes render `HeroSlideshow` behind `bg-ink/70`. Phase 2 also changed their padding from `py-14 sm:py-16` to `py-16 sm:py-24` (64/96px vs DESIGN.md 3.3's 56/72/96) — see the Phase 2 re-verification table below. |
| src/features/shared/components/scroll-reveal-observer.tsx | 7-46 | Design Tokens / Styling | Reported as injecting CSS through a `<style>` element and hard-coding motion values (4px/-4px transforms, 280/250/220ms durations, stagger delays, 0.985 scale), conflicting with AGENTS.md Section 6's no inline styles/CSS-in-JS and token-only rules and DESIGN.md Section 3.4. | RESOLVED — re-verified 2026-11-30 against `d176f00` + working tree: no `<style>` element or inline `style` anywhere in `src/` (grep); the component now uses token classes only (`translate-y-2` = the DESIGN.md 3.4 8px fade-up, `motion-safe:duration-300` within the 200–300ms band, `motion-safe:ease-design`, standard `delay-*` tokens), returns early on `prefers-reduced-motion` or a missing `IntersectionObserver`, and is mounted once in `(public)/layout.tsx:18` with cleanup on unmount and pathname change. The original description no longer matches the code. |

### Phase 2 re-verification — 2026-11-30 (commit `d176f00` + working tree)
Scope: the three in-scope Phase 2 fixes — observer mount, hero dedup, spacing tokens.

| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/features/home/components/hero-section.tsx | 37-38 | Documentation accuracy | Uncommitted comment states the HeroSlideshow override is "logged in docs/qa/outstanding-findings.md", but that file's findings table is empty — no such entry exists (file unmodified in git). | OPEN (low) |
| src/features/home/components/trust-strip.tsx; src/app/(public)/compare/page.tsx; src/app/(public)/saved-vehicles/page.tsx; src/app/(public)/track/page.tsx; src/app/(public)/book-viewing/page.tsx; src/features/about/components/about-hero.tsx; src/features/contact/components/contact-hero.tsx | 14; 225; 101; 51; 54; 30; 31 | Design Tokens / Spacing | Section vertical padding still outside DESIGN.md 3.3's 56/72/96px: `py-10 sm:py-12` (40/48), `py-12` (48), `py-16` (64), `py-14 sm:py-16` (56/64), `py-16 lg:py-24` (64/96), and `py-16 sm:py-24` (64/96) on the About/Contact heroes (changed by Phase 2 from `py-14 sm:py-16`). Update 2026-11-30: trust-strip changed to `py-12` (48px) — improved but still below the 56px mobile section padding. | OPEN (low — pre-existing except the two heroes) |
| ~96 files under src/app/(public), src/components, src/features (grep) | — | Design Tokens / Spacing; Icon sizing | Off-scale spacing classes remain codebase-wide outside the Phase 2 files (e.g. `gap-1.5`, `px-2.5`, `px-3.5`, `py-1.5`, `gap-2.5`, `px-5`, `gap-10`), plus ~189 `size-4` (16px) usages vs DESIGN.md 3.5's 20–24px icons (one of which is a checkbox input, not an icon). Phase 2 fixed only the instances named in the rows above. | OPEN (low — pre-existing, not introduced by Phase 2) |
| src/components/shared/vehicle-card.tsx:50,68,105; src/features/home/components/body-type-tiles.tsx:27; src/features/home/components/collection-panels.tsx:34; src/features/about/components/about-team.tsx:56; src/components/shared/section-header.tsx:53,56 | — | Design / Motion | Phase 2 adds hover lifts (`hover:-translate-y-1` / `-translate-y-0.5`) and an animated underline/arrow that are not in DESIGN.md 3.4's allowed-motion list nor the Section 4 vehicle-card hover spec (zoom, border, shadow). All are `motion-safe`/`motion-reduce` guarded. The 2026-11-30 working tree adds two more instances in `vehicle-card.tsx`: the "View details" button lifts on `group-hover:-translate-y-1` (line 105) and the favourite button rests offset at `lg:translate-y-1` before sliding on hover (line 68). Update 2026-11-30 (second batch): the hover lifts in `about-values.tsx:56` and `trust-strip.tsx:21` were removed from those cards — remaining instances are the ones listed. | OPEN (low — needs design-owner confirmation) |

### Saved-vehicles + header search feature audit — 2026-11-30 (uncommitted working tree)
Files audited: `src/hooks/use-saved-vehicles.ts`, `src/components/shared/favourite-toggle-button.tsx`, `src/components/layout/header-search-modal.tsx`, `src/components/layout/site-header.tsx`, `src/components/shared/vehicle-card.tsx`, `src/features/vehicles/components/vehicle-quick-actions.tsx`, `src/features/vehicles/components/vehicle-purchase-card.tsx`, `src/features/vehicles/components/vehicle-active-filters.tsx`, `src/features/vehicles/mocks.ts`, `src/features/saved-vehicles/components/remove-saved-button.tsx`, `src/features/saved-vehicles/components/clear-saved-button.tsx`, `src/features/saved-vehicles/components/saved-vehicle-card.tsx`, `src/features/home/components/hero-section.tsx`.

| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/features/saved-vehicles/components/remove-saved-button.tsx | 26-37 | Code quality / logic | With `vehicleId` present and `defaultSaved = true` (how `saved-vehicle-card.tsx:42` uses it), `saved = hasPersistedEntry \|\| localSaved` can never become false: click 1 adds the id to storage (persisted=true) while `localSaved` flips to false; click 2 removes it from storage while `localSaved` flips to true. `aria-pressed` stays `true` and the label stays "Remove …" for every click, so the button can never show its unsaved state. Derive from one source of truth (storage *or* local state), not an OR of both. Severity: MEDIUM. | OPEN |
| src/features/vehicles/components/vehicle-quick-actions.tsx | 16 | Code quality / hard-coded data | Default parameter `vehicleId = "land-rover-defender-110-d300-hse-2021"` hard-codes a sample vehicle slug; any caller omitting the prop silently toggles that vehicle. `vehicle-purchase-card.tsx` passes `vehicleId`, so the fallback is only a trap — make the prop required (AGENTS.md Section 15: no hard-coded business data). Severity: LOW. | OPEN |
| src/components/layout/header-search-modal.tsx | 149-286 | Accessibility | The `role="dialog" aria-modal="true"` dialog has no focus trap and does not return focus to its trigger on close, and the background page stays scrollable while open. Esc close, backdrop close, labelled heading, visible input label and result `<ul>` are correct. Severity: LOW. | OPEN |
| src/components/layout/site-header.tsx | 86-88 | Design / Screen Specification | The search trigger now renders at every breakpoint (the previous `hidden lg:inline-flex` was removed); DESIGN.md Section 5.1's mobile header specifies only the saved-heart and menu icon buttons. Severity: LOW — owner decision, search on mobile may be desirable. | OPEN |
| src/app/(public)/saved-vehicles/page.tsx (behaviour of clear/remove buttons) | 14-20 | Behaviour / completeness (interim) | "Clear all saved" and the remove buttons mutate localStorage, but the /saved-vehicles list renders static `savedVehicles` mock data so cards never disappear; the mock slug set also differs from the vehicle-list slug set, so nothing saved from /vehicles appears on this page. Documented interim layer (`docs/TASKS.md` NEEDS-BACKEND: Saved vehicles list query + mutations). Severity: LOW (known, pending backend). | OPEN (known interim — tracked in TASKS.md) |
| src/components/layout/site-header.tsx:49; src/components/layout/site-footer.tsx:98 | Design / Assets | Header and footer load `/brand/logo-white.png` and `/brand/logo-black.png` instead of DESIGN.md Section 1's `khans_logo_white_tight.png` / `khans_logo_black_tight.png`; only the white tight file exists in `public/brand/` (the black tight file is missing from the repo). Pre-existing, not introduced by this change. Severity: LOW. | OPEN (pre-existing — asset handoff needed for the black tight logo) |

Audit positives for these files (verified, no issue): zero arbitrary Tailwind values and zero hard-coded hex colours in all 13 files (grep); `q` search parameter is Zod-validated in `vehicleListSearchSchema` and round-trips through `buildVehicleListQuery` and the `VehicleActiveFilters` chip; all internal links resolve (`/vehicles/[id]` is a dynamic segment that renders without `notFound()` for any slug; `/request-vehicle`, `/saved-vehicles`, `/vehicles` exist); WhatsApp anchors keep `target="_blank" rel="noopener noreferrer"`; semantic HTML holds (`<article>` cards, `<ul>/<li>` result and spec lists, `<form>/<label>` in the modal, `<nav aria-label>` in the header); pages remain Server Components with interactivity isolated in `"use client"` leaves; localStorage parsing uses `unknown` + type guards (no `any`); every new TODO references the existing `docs/TASKS.md` NEEDS-BACKEND entry.

### Filter sidebar / mobile conversion bar / vehicle detail audit — 2026-11-30 (uncommitted working tree)
Files audited: `src/features/vehicles/components/vehicle-filter-sidebar.tsx`, `src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx` (new), `src/app/(public)/vehicles/[id]/page.tsx`, `src/components/shared/vehicle-card.tsx`.

| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/components/shared/vehicle-card.tsx | 59 | Design Tokens / Motion | The image hover zoom was changed from `scale-103` to `scale-105` in this diff. DESIGN.md Section 3.4 and the Section 4 vehicle-card spec both fix card hover zoom at **1.03**, and `scale: { 103: … }` exists as a token in `tailwind.config.ts` — the change moves away from the correct token to a value outside the spec. Severity: MEDIUM (spec regression introduced by this change). | OPEN |
| src/features/vehicles/components/vehicle-filter-sidebar.tsx | 42-43, 223-261, 286-322 | Design / visual (needs browser verification) | The price and year sliders use `appearance-none accent-ink`, but no `::-webkit-slider-thumb` / `::-moz-range-thumb` styles exist anywhere (`src/app/globals.css` contains no range/slider rules and there is no `src/styles/`). With `appearance: none` the UA removes the default thumb and `accent-color` has no effect, so the slider thumbs most likely render invisible in Chrome/Safari/Firefox — the bar is draggable but has no visible handle. Severity: MEDIUM (not browser-verified in this session). | OPEN |
| src/features/vehicles/components/vehicle-filter-sidebar.tsx | 78-84, 223-261, 286-322, 434-444 | Code quality / logic | Range inputs are always-successful GET controls, so every submit appends `min_price`/`max_price`/`year_from`/`year_to` even when the user never touched a slider (defaults 0–20,000,000 / 2000–2026). `activeFilterCount` then counts price and year as active whenever those params appear, so the mobile "Filters" badge can show "2" with no real filter set, and the URL carries junk params (`buildVehicleListQuery` skips 0 but not `max_price`/`year_*`). Severity: LOW. | OPEN |
| src/features/vehicles/components/vehicle-filter-sidebar.tsx | 481-520 | Accessibility | The mobile filter drawer (`role="dialog" aria-modal="true"`) correctly handles Esc and backdrop click, has a labelled heading (`useId`) and a labelled close button, but has no focus trap, does not move focus into the dialog on open, and does not return focus to the "Filters" trigger on close; the background page stays scrollable. Same gap class as `header-search-modal.tsx`. Severity: LOW. | OPEN |
| src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx | 60-86 | Design / Screen Specification | DESIGN.md Screen 3 specifies the mobile bar as "price on the left and 'Reserve' plus a WhatsApp icon on the right"; the implementation renders "Book Viewing" + "Reserve" and no WhatsApp action. Severity: LOW — possibly a deliberate enhancement; owner decision. | OPEN |
| src/features/vehicles/components/vehicle-mobile-conversion-bar.tsx | 40-49 | Behaviour (needs browser verification) | Once scrolled past 420px the fixed bar stays visible on mobile with no page-bottom padding compensation, so the bottom of the footer remains covered while it is shown. Severity: LOW (not browser-verified). | OPEN |

Audit positives for these files (verified, no issue): zero arbitrary Tailwind values and zero hard-coded hex colours in all four files (grep) — the sidebar's Navy/Wine paint swatches reuse the `info`/`danger` tokens with a comment noting the open token proposal; semantic HTML is strong (`<aside>` landmark, `<form method="get">`, `<details>/<summary>` accordions, `<fieldset>/<legend>` incl. `sr-only` legends, `label htmlFor` on every control, `sr-only` text on colour swatches, 44px `min-h-11` tap targets); duplicate DOM ids between the simultaneously-mounted desktop and mobile forms are avoided by the `idPrefix` prop; routing is correct (`/vehicles`, `/vehicles/[id]/book`, `/vehicles/[id]/reserve` all exist; the sidebar's hidden inputs preserve `q`/`sort`/`view` on submit); the conversion bar hides its links with `tabIndex={-1}` + `aria-hidden` when invisible and uses only `motion-safe` transitions; `vehicles/[id]/page.tsx` changes are pure token fixes (`py-2.5`→`py-2`, `gap-1.5`→`gap-2`, `px-2.5`→`px-2`, `pt-5`→`pt-6`, `size-4`→`size-5` icons); `vehicle-card.tsx` keeps semantic `<article>`, real `alt` text, `next/image` `sizes`, and `target="_blank" rel="noopener noreferrer"` on WhatsApp; both new/changed interactive components are `"use client"` leaves while the page stays a Server Component.

### About / terms / cookies / empty-state / search audit — 2026-11-30 (uncommitted working tree)
Files audited: `src/features/about/components/about-story.tsx`, `src/features/about/components/about-values.tsx`, `src/app/(public)/terms/page.tsx`, `src/features/terms/components/terms-sections.tsx`, `src/features/terms/components/terms-glance.tsx`, `src/app/(public)/cookie-policy/page.tsx`, `src/features/cookies/components/cookie-policy-sections.tsx`, `src/features/vehicles/components/vehicle-list-empty.tsx`, `src/features/saved-vehicles/components/saved-empty-state.tsx`, `src/components/layout/header-search-modal.tsx`, `src/features/home/components/why-choose-us.tsx`, `src/features/home/components/trust-strip.tsx`.

| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/app/(public)/cookie-policy/page.tsx | — | Routing / Screen Specification | The page is served at `/cookie-policy`, but DESIGN.md Screen 12B specifies the Cookie Policy at **`/cookies`**. No `next.config` redirect exists, no `docs/DECISIONS.md` entry records the deviation, and no internal link anywhere in `src/` points to the page (the footer links only `/privacy` and `/terms`; the only reference is a code comment in `terms-toc.tsx:9`), so it is reachable only by direct URL. Severity: LOW (page works; path + discoverability need owner decision). | OPEN |
| src/features/vehicles/components/vehicle-list-empty.tsx | 16-20 | Code quality | `<div className="max-w-md space-y-2">` wraps a single `<h2>` — `space-y-2` has no effect with one child and the wrapper adds nothing; dead class/div (AGENTS.md Section 7: no dead code). Severity: LOW. | OPEN |
| src/features/about/components/about-story.tsx:47,57,106; src/features/about/components/about-values.tsx:56-60; src/features/home/components/trust-strip.tsx:21; src/features/home/components/why-choose-us.tsx:35; src/features/vehicles/components/vehicle-list-empty.tsx:12-15; src/features/saved-vehicles/components/saved-empty-state.tsx:12-18 | — | Design / Screen Specification | The restyle introduces visual patterns not present in DESIGN.md: a `first-letter` drop cap (about-story:47), a pull-quote `<blockquote>` for self-authored copy (about-story:57), glass-style cards (`backdrop-blur` + `bg-white/95`/`bg-white/90`/`bg-ivory/90` with resting `shadow-md` — about-values, trust-strip, why-choose-us), and layered double-icon badge ornaments in both empty states. All colours/spacing/radii are tokens and hover lifts were removed, but DESIGN.md Section 0 rule 4 says not to invent new styles per screen, and Section 3.3 prefers borders to shadows on resting cards. Severity: LOW — needs design-owner sign-off. | OPEN (needs design-owner confirmation) |

Audit positives for these files (verified, no issue): zero arbitrary Tailwind values and zero hard-coded hex colours in all 12 files (grep); the terms/cookies diffs are pure token corrections (`gap-1.5`→`gap-2`, `gap-2.5`→`gap-2`, `size-4`/`size-7`→`size-5`/`size-6`, `size-3.5`→`size-5`, `px-3.5`→`px-3`, `py-1.5`/`py-0.5`→`py-1`, `mt-0.5`→`mt-1`, `space-y-2.5`→`space-y-2`, `w-1.5`→`w-1`, `size-10`→`size-12`, `max-w-4xl`→`max-w-3xl` — the last moves the policy text toward DESIGN 12A/B's 720px column); `sm:pb-14 lg:pb-18` on the cookie page uses the custom `spacing.18` token (compiles); heading order is correct everywhere (page `h1` → section `h2` → card `h3`, incl. the new empty-state `h2`s); only `header-search-modal.tsx` is `"use client"` — the About/terms/cookies pages and empty states remain Server Components with interactivity isolated in feature leaves; routing is correct (`/`, `/vehicles`, `/request-vehicle`, `/terms`, `/cookie-policy` all exist; breadcrumb and CTA links use `next/link`; the plain `<a>` elements in `cookie-policy-sections.tsx:360,370` are `mailto:`/`tel:` from `siteConfig.links`, where `<a>` is correct); all icons are `aria-hidden`, blockquote/`<article>`/`<ul>` semantics are sound, and `siteConfig.yearFounded` correctly still renders the `[YEAR FOUNDED]` placeholder (now inside the new heritage card — expected until the owner supplies the value); `first-letter:*`, `backdrop-blur`, `bg-white/95`, `hover:border-champagne/40` and `bg-champagne-tint/60` were confirmed to emit valid CSS via a Tailwind CLI compile; the `header-search-modal` empty-state restyle does not affect the previously logged focus-management gap (that row stays OPEN).

### 2026-11-30 audit — latest UI commit (`e9af798`)
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/app/(public)/sell-or-trade/page.tsx | 78 | Design Tokens / Spacing | The section uses `py-12 sm:py-16 lg:py-20` (48/64/80px), rather than the DESIGN.md Section 3.3 section padding of 56/72/96px. Similar page wrappers use this spacing at `request-vehicle/page.tsx:23`, `track/[id]/page.tsx:28`, `vehicles/page.tsx:29`, `vehicles/[id]/book/page.tsx:28`, and `vehicles/[id]/reserve/page.tsx:27`. | RESOLVED — re-verified 2026-11-30 (commit `d176f00`): all six named instances now use `py-14 sm:py-18 lg:py-24` (56/72/96px), the pattern is adopted across the public feature sections, `spacing: { 18: "72px" }` was added to `tailwind.config.ts:45`, and the compiled CSS was checked with the Tailwind CLI (`.sm\:py-18 { padding-top: 72px }`). Residual off-spec paddings elsewhere are tracked in the Phase 2 re-verification table above. |
| src/components/layout/site-footer.tsx | 47, 55, 69, 72, 94, 105, 123, 126; src/components/shared/status-badge.tsx | Design Tokens / Spacing | Recent changes introduce spacing values outside the DESIGN.md Section 3.3 scale, including `gap-1.5`/`py-1.5` (6px), `px-2.5`/`mb-2.5`/`gap-2.5` (10px), `px-3.5` (14px), and footer `pb-5` (20px). The status badge also uses `gap-1.5` and a `size-1.5` dot. Latest commit adds `gap-10` (40px) to `track/[id]/page.tsx:41` and dashboard layout gaps at `admin/dashboard/page.tsx:24,30`. | RESOLVED (named instances) — re-verified 2026-11-30: footer `py-1.5`→`py-2`, `gap-1.5`→`gap-2`, `mb-2.5`→`mb-3`, `pb-5`→`pb-6`, `gap-2.5`→`gap-3`; status badge `gap-1.5`→`gap-2` and `size-1.5`→`size-2`; `track/[id]:41` and `admin/dashboard:24,30` `gap-10`→`gap-8`. Similar off-scale classes remain in other files — see the Phase 2 re-verification table. |
| src/components/layout/site-footer.tsx | 113, 128, 136, 145, 150 | Design Tokens / Icon sizing | The latest footer change reduces social and contact icons to `size-4` (16px), below DESIGN.md Section 3.5's 20–24px icon size. | RESOLVED — re-verified 2026-11-30: footer social and contact icons are now `size-5` (20px) at `site-footer.tsx:113,128,136,145,150`, within DESIGN.md Section 3.5's 20–24px. 16px `size-4` icons remain elsewhere — see the Phase 2 re-verification table. |

Semantic HTML review of the latest UI commit: no new semantic HTML violations identified. The mobile admin navigation uses a native `<details>/<summary>` disclosure, and the cookie-policy table is wrapped for horizontal overflow.

### 2026-12-02 audit — Phase 4b public lead-capture forms (uncommitted working-tree edits)
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/features/booking/components/booking-form.tsx | 149 | Correctness / data contract | `vehicleId: params.id ?? ""` sends the route **slug** as `vehicleId`; `submitBooking` looks up `prisma.vehicle.findUnique({ where: { id } })` against PKs like `veh_001`, so the lookup always fails and every booking returns "That vehicle is no longer listed." — the booking form can never succeed on a real vehicle. No slug→id resolver exists (`src/lib/vehicles.ts` only has `getVehicleBySlug`). Severity: HIGH. | OPEN |
| src/features/contact/components/contact-form.tsx; src/features/trade-in/components/trade-in-form.tsx; src/features/booking/components/booking-form.tsx | 255; 171; 175 | Accessibility / focus management | On success the form is replaced by `<article role="status">` with no focus move — keyboard focus drops to `<body>` when the submit button unmounts; screen-reader announcement relies solely on the implicit live region. Severity: MEDIUM. | OPEN |
| src/features/contact/components/contact-form.tsx | 56-58, 249 | Consistency / UX (pending state) | `ConsentGate` only honours `disabled={!agreed}` and has no `pending` prop, so the contact submit button stays visually enabled with no pending feedback while the action runs (double-submit is still guarded by `if (pending) return`); trade-in and booking disable on pending. Severity: MEDIUM. | OPEN |
| src/features/booking/components/booking-form.tsx | 204-205 | React correctness | `extraMessages.map((message) => <p key={message}>)` keys on message text; duplicate backend field-error messages would collide. Severity: LOW. | OPEN |
| src/features/contact/components/contact-form.tsx; src/features/trade-in/components/trade-in-form.tsx; src/features/booking/components/booking-form.tsx | consent links | Routing (pre-existing) | Consent lines link to `/privacy`, but the page lives at `/privacy-policy` with no redirect — the link 404s. Same root cause as the CRITICAL privacy row above; the forms are new link sources. Severity: LOW (duplicate of the privacy completeness row). | OPEN (cross-ref: privacy-policy row) |
| src/features/contact/components/contact-form.tsx; src/features/trade-in/components/trade-in-form.tsx | — | Data contract (documented) | Contact `vehicle`/`interest` and trade-in `intent_type`, `transmission`, `fuel`, `condition`, `photos`, etc. are collected by the UI but not sent (schemas are `.strict()`). Documented gaps in `docs/TASKS.md` Phase 4b note and schema comments. Severity: INFO. | INFO (documented in TASKS.md) |

## 1. Completeness Check
| Route | Expected File Path | Status |
|-------|--------------------|--------|
| / | src/app/(public)/page.tsx | FOUND |
| /vehicles | src/app/(public)/vehicles/page.tsx | FOUND |
| /vehicles/[id] | src/app/(public)/vehicles/[id]/page.tsx | FOUND |
| /saved-vehicles | src/app/(public)/saved-vehicles/page.tsx | FOUND |
| /compare | src/app/(public)/compare/page.tsx | FOUND |
| /sell-or-trade | src/app/(public)/sell-or-trade/page.tsx | FOUND |
| /book-viewing | src/app/(public)/book-viewing/page.tsx | FOUND |
| /faq | src/app/(public)/faq/page.tsx | FOUND |
| /privacy-policy | src/app/(public)/privacy-policy/page.tsx | MISSING — Severity: CRITICAL |
| /cookie-policy | src/app/(public)/cookie-policy/page.tsx | FOUND |
| /terms | src/app/(public)/terms/page.tsx | FOUND |
| /admin/dashboard | src/app/(admin)/admin/dashboard/page.tsx | FOUND |
| /admin/inventory | src/app/(admin)/admin/inventory/page.tsx | FOUND |
| /admin/add-vehicle | src/app/(admin)/admin/add-vehicle/page.tsx | FOUND |
| /admin/vehicles/[id]/edit | src/app/(admin)/admin/vehicles/[id]/edit/page.tsx | FOUND |
| /admin/deals | src/app/(admin)/admin/deals/page.tsx | FOUND |
| /admin/deals/[id] | src/app/(admin)/admin/deals/[id]/page.tsx | FOUND |
| /admin/customers | src/app/(admin)/admin/customers/page.tsx | FOUND |
| /admin/customers/[id] | src/app/(admin)/admin/customers/[id]/page.tsx | FOUND |
| /admin/shipments | src/app/(admin)/admin/shipments/page.tsx | FOUND |
| /admin/enquiries | src/app/(admin)/admin/enquiries/page.tsx | FOUND |
| /admin/costing | src/app/(admin)/admin/costing/page.tsx | FOUND |
| /admin/payments | src/app/(admin)/admin/payments/page.tsx | FOUND |
| /admin/settings | src/app/(admin)/admin/settings/page.tsx | FOUND |
| /admin/settings/payments | src/app/(admin)/admin/settings/payments/page.tsx | FOUND |

## 2. Code Quality Violations
| File Path | Line # (approx) | Rule Violated | Description of Issue | Status / Fix |
|-----------|-----------------|---------------|----------------------|--------------|
| src/features/home/components/hero-section.tsx | 38, 41 | Next.js Links / Routing | Internal destinations used plain `<a>`; `/sell` had no matching page (the available Sell or Trade In page is `/sell-or-trade`). | RESOLVED — `<a>` → `<Link>`, href → `/sell-or-trade`. |
| src/features/home/components/collection-panels.tsx | 31, 51-62 | Semantic HTML / Next.js Links | Collection cards used `<div>` wrappers; internal vehicle routes used plain `<a>`. | RESOLVED — `<div>` → `<article>`, `<a>` → `<Link>`. |
| src/features/home/components/sell-trade-band.tsx | 21 | Next.js Links / Routing | Plain `<a>` pointed to the missing `/sell` route. | RESOLVED — `<a>` → `<Link>`, href → `/sell-or-trade`. |
| src/components/layout/site-header.tsx | 98, 113, 125 | Routing / External Links | Saved link pointed to `/saved`; WhatsApp links omitted `target="_blank"` and `rel="noopener noreferrer"`. | RESOLVED — href → `/saved-vehicles`; `target`/`rel` added. |
| src/app/(admin)/admin/deals/[id]/page.tsx | 398 | Routing | Vehicle Listing link pointed to `/admin/vehicles/{id}`, which has no matching page. | RESOLVED — href → `/vehicles/${deal.vehicle.id}` (public Vehicle Detail route). |
| src/features/admin/components/recent-vehicles.tsx | 15 | Routing | Inventory catalog link pointed to `/admin/vehicles`, which has no matching page. | RESOLVED — `viewAllHref` → `/admin/inventory`. |
| src/features/admin/components/viewings-toolbar.tsx | 58 | Routing / Accessibility | `#availability` had no matching target ID. | RESOLVED — replaced with `<Link href="/admin/settings">`. |
| src/components/layout/mobile-nav.tsx | 110 | External Links | WhatsApp link lacked `target="_blank"` and `rel="noopener noreferrer"`. | RESOLVED — `target`/`rel` added. |
| src/components/shared/vehicle-card.tsx | 111 | External Links | WhatsApp link lacked `target="_blank"` and `rel="noopener noreferrer"`. | RESOLVED — `target`/`rel` added. |
| src/components/shared/whatsapp-float.tsx | 9 | External Links | WhatsApp link lacked `target="_blank"` and `rel="noopener noreferrer"`. | RESOLVED — `target`/`rel` added. |
| src/features/contact/components/contact-details.tsx | 38, 78 | External Links / Routing | WhatsApp links lacked required `target`/`rel`; “Get directions” pointed to WhatsApp. | RESOLVED — `target`/`rel` added; “Get directions” → Google Maps query URL. |
| src/features/home/components/visit-us-section.tsx | 57 | External Links | WhatsApp link lacked `target="_blank"` and `rel="noopener noreferrer"`. | RESOLVED — `target`/`rel` added. |
| src/features/admin/components/shipment-board.tsx | 186-195 | Semantic HTML | Repeated shipment cards used a plain `<div>` instead of list/item semantics. | RESOLVED — `<div>` → `<ul>`, cards wrapped in `<li>`. |
| src/features/admin/components/customer-tabs.tsx | 31-35, 58-67 | Accessibility | Inactive tabs' `aria-controls` pointed to panel IDs absent from the DOM. | RESOLVED — all panels rendered with `hidden` (enquiries-tabs.tsx pattern). |
| src/features/admin/components/payments-toolbar-tabs.tsx | 23-50 | Accessibility | Tab roles were used without associated `tabpanel` semantics or control references. | RESOLVED — invalid tab ARIA replaced with `role="group"`. |
| src/features/compare/components/compare-controls.tsx | 52 | Design Tokens | Arbitrary Tailwind value `after:content-['']` was used. | RESOLVED — removed; redundant under Tailwind 3.4 (before/after variants supply `content: var(--tw-content)`), knob unchanged. |
| src/features/reservation/components/reserve-form.tsx | 46-123, 149-189 | Accessibility | Nested `<label>` elements wrapped the proof upload and finance controls. | RESOLVED — outer card labels → `<div>` with the heading row as the radio's `<label>`; nesting removed. |
| src/features/vehicles/components/vehicle-specs.tsx | 17-45 | Semantic HTML | Vehicle specifications used nested `<div>`/`<span>` instead of a semantic table. | RESOLVED — converted to `<table>` with `<th scope="row">`/`<td>`. |
| src/app/(public)/faq/page.tsx | 130-139 | Next.js Links | In-page category links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: same-page fragment anchors (`#faq-…`), not internal routes; plain `<a>` is the correct element and preserves native scrolling. |
| src/features/cookies/components/cookie-toc.tsx | 33-48 | Next.js Links | In-page table-of-contents links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: same-page fragment anchors. |
| src/features/terms/components/terms-toc.tsx | 37-52 | Next.js Links | In-page table-of-contents links use plain `<a>` elements. | FALSE POSITIVE — Code is correct: same-page fragment anchors. |

## 3. Summary
- Total Screens Checked: 33 page.tsx files in the scoped public/admin route trees (25 required route checks plus all additional page files found).
- Missing Screens: 1
- Quality Violations Found: 21

Remediation pass (2026-11-29):
- Violations fixed: 18
- False positives: 3 (same-page fragment anchors — code correct)
- Still open: the completeness item (Privacy Policy page, Severity CRITICAL) remains open; building that screen is out of scope for code remediation.
- Verification: `pnpm lint` ✔ No ESLint warnings or errors; `pnpm typecheck` clean.

---

## 2026-11-30 — Phase 2 in-scope re-verification + saved-vehicles/header-search feature audit

Read-only audit of the uncommitted working tree (13 files listed in the feature table above) plus commit `d176f00` ("Phase 2 motion & media"). No source files were modified by this auditor.

### Phase 2 fixes re-verified

1. **Observer mount — PASS.** `ScrollRevealObserver` is mounted exactly once, in `src/app/(public)/layout.tsx:18` inside the public `<main>` landmark; the admin layout does not mount it. It renders `null`, re-runs its effect on `usePathname()` change, and its cleanup disconnects the `IntersectionObserver` and strips pending classes. `prefers-reduced-motion` or a missing `IntersectionObserver` returns early, so content is never hidden for those users. Token check: no `<style>` element or inline styles anywhere in `src/` (grep); `translate-y-2` (8px) matches DESIGN.md 3.4's fade-up, `motion-safe:duration-300` sits inside the 200–300ms band, and `ease-design` compiles to `cubic-bezier(0.22, 1, 0.36, 1)` (Tailwind CLI output checked). The earlier `<style>`-injection finding was stale → row marked RESOLVED. Non-blocking notes: transition classes are left on revealed elements after cleanup (idempotent, harmless), and elements injected after mount (future "load more") are not observed — they simply render without the entrance animation.
2. **Hero dedup — PASS.** Home (`hero-section.tsx:45`), About (`about-hero.tsx:31`) and Contact (`contact-hero.tsx:32`) all render the single shared `src/features/shared/components/hero-slideshow.tsx`; it is the only slide-state/`setInterval` implementation in `src/` (per-slide data arrays are page config, not duplicated logic). The autoplay and About/Contact hero-imagery findings stay OPEN because they are design decisions, not dedup defects. One new low finding: the uncommitted hero comment cites `docs/qa/outstanding-findings.md` as the override log, but that file's table is empty (row in the Phase 2 table).
3. **Spacing tokens — PASS for the named instances.** The 48/64/80px section-padding row and the off-scale gap/padding/icon rows in the footer, status badge, track detail and admin dashboard are fixed (rows 40–42 marked RESOLVED with evidence); `tailwind.config.ts` extends `spacing.18 = 72px` and the Tailwind CLI compile confirms `sm:py-18` emits `padding-top: 72px`. Residuals outside those named files (other off-spec section paddings, codebase-wide off-scale micro-spacing, 16px icons, Phase 2 hover lifts) are logged in the Phase 2 re-verification table rather than silently closed.

### Feature audit result (13 files)

- 6 issues logged: 1 MEDIUM (remove-saved-button can never reach its unsaved state), 5 LOW (hard-coded default slug in quick actions; search dialog missing focus trap/restore and scroll lock; search trigger added to the mobile header against DESIGN 5.1; clear/remove do not affect the static saved list — known interim; header/footer logo files not the DESIGN 1 tight variants, black tight asset missing).
- Verified clean: design tokens (no arbitrary values, no hex colours), routing (all internal hrefs resolve; WhatsApp `target`/`rel` intact), semantic HTML (`article`/`ul`/`li`/`form`/`label`/`nav`), Server Component boundaries (interactivity isolated in client leaves), Zod validation of the new `q` parameter, `unknown`-based localStorage parsing (no `any`), TODOs backed by the `docs/TASKS.md` NEEDS-BACKEND entry.

### Verification run this session

- `pnpm lint` ✔ "No ESLint warnings or errors"
- `pnpm typecheck` ✔ `tsc --noEmit` clean
- `pnpm test` ✖ vitest exits 1 with "No test files found" — the repo currently has no unit test files; not a regression of these changes, but AGENTS.md Section 9 expects Vitest coverage.
- Tailwind CLI compile of `tailwind.config.ts` ✔ — `sm:py-18`, `ease-design`, `scale-103`, `fill-champagne`, `min-w-4`, `sm:pt-20`, `divide-stone` all emit valid CSS.
- Not run: `pnpm build`, browser/breakpoint QA (no source changes made by this auditor).

---

## 2026-11-30 log — filter sidebar / mobile conversion bar / vehicle detail audit

Read-only audit of the uncommitted working tree: `vehicle-filter-sidebar.tsx` (674-line rewrite), new `vehicle-mobile-conversion-bar.tsx`, `vehicles/[id]/page.tsx`, `vehicle-card.tsx`. No source files were modified by this auditor.

- **Result:** 6 issues logged (2 MEDIUM, 4 LOW) in the "Filter sidebar / mobile conversion bar / vehicle detail" table under Active Issues — the `scale-105` hover-zoom spec regression in `vehicle-card.tsx:59`, invisible range-slider thumbs under `appearance-none` (needs browser verification), default range params polluting the filter badge/URL, missing focus management in the mobile filter drawer, the conversion bar's action set deviating from DESIGN Screen 3, and footer content covered by the fixed bar. The hover-lift row was extended with two new `vehicle-card.tsx` instances (lines 68, 105).
- **Verified clean:** no arbitrary Tailwind values or hex colours; semantic `<aside>/<form>/<details>/<fieldset>/<legend>/<article>` markup with labels and `sr-only` legends; all routes resolve; `idPrefix` prevents duplicate form-control ids; conversion bar hides focusable links when invisible; `vehicles/[id]/page.tsx` diff is pure spacing/icon token fixes; Server Component boundaries intact.
- Verification: `pnpm lint` ✔ "No ESLint warnings or errors"; `pnpm typecheck` ✔ clean; `pnpm test` ✖ "No test files found" (no unit tests in repo); Tailwind config inspected directly for `aspect-card`, `text-price`, `h3-lg`, `borderRadius` (all present). Not run: `pnpm build`, browser QA — the slider-thumb and fixed-bar findings are marked as needing browser verification.

---

## 2026-11-30 log — about / terms / cookies / empty-state / search audit

Read-only audit of the 12 modified files listed in the "About / terms / cookies / empty-state / search" table. No source files were modified by this auditor.

- **Result:** 3 new issues logged, all LOW — the Cookie Policy route (`/cookie-policy` vs DESIGN Screen 12B's `/cookies`, no redirect, no internal links, no DECISIONS entry), dead `space-y-2` wrapper in `vehicle-list-empty.tsx`, and a consolidated design-owner row for the new non-DESIGN visual patterns (drop cap, pull-quote blockquote, `backdrop-blur` glass cards, layered empty-state badges). Two tracked Phase 2 rows were updated with evidence: the trust-strip section padding row (`py-10 sm:py-12` → `py-12`, still below 56px) and the hover-lift row (lifts removed from `about-values.tsx:56` and `trust-strip.tsx:21`; remaining instances listed).
- **Verified clean:** no arbitrary Tailwind values or hex colours in any of the 12 files; heading hierarchy `h1 → h2 → h3` intact including the new empty-state headings; Server Component boundaries intact (only the search modal is a client leaf); all internal hrefs resolve and `mailto:`/`tel:` anchors correctly stay plain `<a>`; tokens compile (`first-letter:*`, `backdrop-blur`, opacity variants, `pb-18` confirmed via Tailwind CLI output); `[YEAR FOUNDED]` placeholder correctly preserved in the new heritage card.
- Verification: `pnpm lint` ✔ "No ESLint warnings or errors"; `pnpm typecheck` ✔ clean; Tailwind CLI compile ✔. Not run: `pnpm build`, `pnpm test` (unchanged since last run — no test files), browser/breakpoint QA.

---

## Frontend Audit — Vehicle Detail — 2026-12-01

Read-only audit of the Vehicle Detail deliverables: `src/app/(public)/vehicles/[id]/page.tsx`, `src/features/vehicles/detail-mocks.ts`, and the components `vehicle-gallery`, `vehicle-finance-options`, `vehicle-quick-actions`, `vehicle-overview`, `vehicle-specs`, `vehicle-equipment`, `vehicle-dossier`, `vehicle-purchase-card`, `similar-vehicles` (plus the page-imported `vehicle-mobile-conversion-bar`), against root `DESIGN.md` and `AGENTS.md`. No source files were modified by this auditor.

### Findings

| # | Severity | File | Line(s) | Rule Violated | Description | Status |
|---|----------|------|---------|---------------|-------------|--------|
| 1 | MEDIUM | src/app/(public)/vehicles/[id]/page.tsx | 80 | Design Tokens / Accessibility (contrast) | Breadcrumb uses `text-mist` for its links. DESIGN.md Section 4 specifies breadcrumbs as Small **`slate`**, and `mist` (#8A8D94) on `ivory` is ≈3.1:1 — below the 4.5:1 AA minimum for 14px text. | OPEN |
| 2 | MEDIUM | src/features/vehicles/components/vehicle-purchase-card.tsx; vehicle-finance-options.tsx; vehicle-specs.tsx | purchase-card 28, 40, 61; finance-options 54; specs 26 | Design Tokens (correct token use) / Accessibility | `text-mist` is used for real content (REF label, price note, quick-spec labels, finance footnote, spec row labels). DESIGN.md 3.1 defines `mist` as *placeholder/disabled only*; on white it is ≈3.3:1, failing AA. Use `slate` (or `mist` only for genuinely placeholder text). | OPEN |
| 3 | MEDIUM | src/features/vehicles/components/vehicle-gallery.tsx vs vehicle-quick-actions.tsx | gallery 33, 58-71; quick-actions 17-41 | Code quality / consistency | Two independent "saved" states: the gallery heart is local `useState` while the sidebar Save button reads `useSavedVehicles`. Saving in the gallery does not update the sidebar (and vice versa), so the same screen shows contradictory saved state. Drive both from `useSavedVehicles`. | OPEN |
| 4 | MEDIUM | src/features/vehicles/components/vehicle-finance-options.tsx | 29-37 | Accessibility / Responsive (touch targets) | The "Finance options" disclosure uses `buttonVariants({ variant: "link", size: "link" })` (`h-auto p-0`), so its tap target is one 14px text line — well under DESIGN.md Section 10's 44px minimum on mobile. | OPEN |
| 5 | MEDIUM | src/features/vehicles/detail-mocks.ts | 45, 107-109, 190-195, 198-200, 206 | AGENTS.md §2.4 / DESIGN.md 0.7 (no invented business facts) | The mock is labelled SAMPLE, but it is rendered as live copy: deposit amount "(KSh 100,000)", "6-Month Warranty", "Fully refundable reservation deposit within 24h", finance terms (20% deposit, 48–60 months, KSh 245,000/mo), "Explore All 38 Vehicles", "160-Point Inspected". These are business policies/figures the owner has not confirmed — confirm or replace with placeholders before launch. | OPEN |
| 6 | MEDIUM | src/features/vehicles/components/vehicle-purchase-card.tsx | 30 | Design / Screen Specification | The vehicle `<h1>` renders at `text-h2` (28/34) with no desktop `lg:text-h1-lg`, so it never reaches DESIGN.md Section 3.2's H1 sizes (48/54 desktop, 34/40 mobile). Screen 3 specifies the make/model/trim as the H1. (`leading-snug` also overrides the token line-height.) | OPEN |
| 7 | LOW | src/features/vehicles/components/similar-vehicles.tsx | 27 | Accessibility (contrast) | "Explore All 38 Vehicles" link uses `hover:text-champagne-dark` — champagne-dark on ivory is ≈3.5:1, below AA for 15px text (hover state; base colour `ink` is fine). DESIGN.md Section 4 also defines the text link as ink with a champagne underline. | OPEN |
| 8 | LOW | src/features/vehicles/components/vehicle-specs.tsx | 20, 45 | Semantic HTML | The spec sheet renders as two adjacent `<table>` elements (one per column) with no `<caption>` and no header row. `<th scope="row">` is correct; a single `<table>` (or captions) would better match "Specifications table (two columns)" in DESIGN.md Screen 3. | OPEN |
| 9 | LOW | src/features/vehicles/components/vehicle-purchase-card.tsx | 77 | Routing / Screen Specification | "Schedule Showroom Viewing" links to `/vehicles/[id]/book`, while DESIGN.md Screen 6C names `/book-viewing` as the booking route reached from Vehicle Detail. Both routes exist and resolve — confirm which is intended (DECISIONS.md entry if deliberate). | OPEN |
| 10 | LOW | src/features/vehicles/components/vehicle-purchase-card.tsx | 20 | Design Tokens / Elevation | Resting card combines a `border-stone` with `shadow-md`; DESIGN.md Section 3.3 prefers borders to shadows for resting cards (md shadow is a hover-level elevation). | OPEN |
| 11 | LOW | src/features/vehicles/components/vehicle-quick-actions.tsx | 53-72 | Code quality / a11y | "Compare" toggles only local pressed state — it never reaches `/compare` or a compare selection. "Share" fails silently (`setCopied(false)` in catch) and the "Link copied" change has no `aria-live` announcement, so keyboard/AT users get no feedback. | OPEN |
| 12 | LOW | src/app/(public)/vehicles/[id]/page.tsx | 49 | Completeness (known interim) | Every `/vehicles/[id]` slug renders the same mock vehicle with no `notFound()`; metadata (lines 21-24) and JSON-LD are hard-coded to the sample. Acceptable at mock stage; swap to `features/vehicles/queries.ts` + per-vehicle metadata when the backend lands. | OPEN (known interim) |

### Verified clean (no issue)

- **Design tokens:** zero arbitrary Tailwind values (`w-[…]`, `text-[#…]`, etc.) and zero hard-coded hex/gradient/inline styles across all audited files (grep). All classes resolve to tokens in `tailwind.config.ts` (`text-eyebrow`, `text-h2-lg`/`h3-lg`, `aspect-card`, `scale-103`, `ease-design`, `py-18`, `min-h-11`, `rounded-sm/md`, `text-price`); colours limited to the token set; all `text-champagne` uses are icons (or champagne on `ink`), and eyebrow labels use `champagne-dark` per DESIGN.md 3.2 — no champagne body text on light backgrounds. Fonts are `font-heading`/`font-body` (Jost/Inter) only; every Lucide icon carries `strokeWidth={1.5}`; no emojis.
- **AGENTS.md:** page is a Server Component (no `"use client"`); interactivity isolated in client leaves (`vehicle-gallery`, `vehicle-finance-options`, `vehicle-quick-actions`, `vehicle-mobile-conversion-bar`); no `any`/`@ts-ignore`; named exports in kebab-case files; no Supabase/data calls in components; contact targets come from `src/config/site.ts` placeholders (`[PHONE]`, `wa.me/[WHATSAPP]`); internal routes use `next/link`, external/full-size image uses `<a target="_blank" rel="noopener noreferrer">` (gallery:72-75).
- **Semantic HTML:** no nested `<main>` — the single landmark comes from `src/app/(public)/layout.tsx:19`; `<article aria-labelledby="vehicle-title">` + `<aside>` purchase card + labelled `<section>`s; one `<h1>` (purchase card) as the first heading in document order, then `h2 → h3` correctly in overview/specs/equipment/dossier/similar; all images have descriptive `alt` (decorative thumbs use `alt=""` behind labelled buttons); icon-only buttons have `aria-label` + `aria-pressed`; specs use `<th scope="row">`; JSON-LD is static `JSON.stringify` output (no user input).
- **Routing:** page lives at `src/app/(public)/vehicles/[id]/page.tsx` (public `/vehicles/[id]`), not in `(admin)`; `/vehicles/[id]/reserve` and `/vehicles/[id]/book` both exist; all gallery/similar images exist under `public/images/vehicle-detail/`.
- **Responsive:** mobile-first single-column grid stacking gallery → purchase card → sections (the task's stack-below rule), `lg:` 8/4 twelve-column grid; no fixed widths that risk horizontal scroll (`max-w-7xl` = the 1280px container, `min-w-0` on grid children); thumbnail strip, quick actions and conversion-bar buttons all meet 44px (`min-h-11`/`h-11`); gallery uses `next/image` `fill` + `sizes` and `priority` only on the first gallery image; focus-visible outlines present (component-level plus the global base rule in `tailwind.config.ts:84`); reduced-motion guarded (`motion-safe:*`).

### Verdict

**PASS WITH FINDINGS.** No CRITICAL or HIGH issues: the screen is correctly routed, semantically sound, token-clean and properly split between Server Component page and small client leaves. 6 MEDIUM and 6 LOW findings are logged above — the most impactful are the two independent "saved" states (MEDIUM #3), `mist` used for real content below AA contrast (MEDIUM #1–2), the sub-44px finance disclosure (MEDIUM #4), unconfirmed business-policy claims in the mock copy (MEDIUM #5), and the under-sized `<h1>` (MEDIUM #6). None block merge; all should be addressed or explicitly accepted before launch.

---

## Phase 6 micro-interactions — 2026-12-01 (fresh audit)

Read-only audit of the Phase 6 working-tree diff (toast provider, saved-state unification, skeletons/loadings, tailwind plugin, admin-shell/button/faq className changes). Verification: `pnpm lint` ✔ "No ESLint warnings or errors"; `pnpm typecheck` ✔ clean; Tailwind CLI compile ✔ (`z-toast`, `toast-in/out`, `:focus-visible` base rule, `.admin-scroll*`, `outline-white` all emit). Not run: `pnpm build`, browser QA.

| # | Sev | File | Finding | Status |
|---|-----|------|---------|--------|
| 1 | MEDIUM | `vehicles/[id]/page.tsx:33,57,61-62` | Undeclared routing-behaviour change: Zod slug regex + `notFound()` now 404s any id not matching `^[a-z0-9-]{1,120}$` (previously every slug rendered the mock), plus JSON-LD `<` escaping — beyond this file's declared Phase 6 scope (toasts/shared state). No internal link breaks (all mock slugs and admin `deal.vehicle.id` = `lr-992` match), but bookmarked/uppercase URLs now 404. Declare it (likely security-audit hardening; also closes Vehicle-Detail finding #12) or drop it. | OPEN |
| 2 | LOW | `toast-provider.tsx:73-77` | Toast always renders a filled champagne Heart, including "Removed from Saved Vehicles" — add and remove look identical; icon doesn't match the message. | OPEN |
| 3 | LOW | `toast-provider.tsx:21,54-58` | Fixed 3s auto-dismiss with no close button or pause (WCAG 2.2.1 timing). Mitigated: the state is redundantly shown on the control (`aria-pressed` + "Saved" label) and announced via the live region. | OPEN |
| 4 | LOW | `vehicles/loading.tsx:10`, `vehicles/[id]/loading.tsx:9` | Entire loading fallback is `aria-hidden` with no sr-only `role="status"` "Loading" text — screen-reader users get silence during route transitions. | OPEN |
| 5 | LOW | `vehicles/loading.tsx:21`, `vehicles/[id]/loading.tsx:54` | Skeleton block heights use default Tailwind values off the DESIGN 3.3 spacing scale (`h-96` = 384px, `h-10` = 40px, `h-64` = 256px); placeholder-only, cosmetic. | OPEN |

Verified clean (no issue):
- **Tokens only:** zero arbitrary values or hex in any changed file; new `z-toast`, toast keyframes and `.admin-scroll*` utilities live in `tailwind.config.ts` and reference existing CSS vars (`--champagne-dark`/`--stone`/`--mist` confirmed in `globals.css:11-15`).
- **Toast spec (DESIGN 4 / 3.4):** ink bg + white text (AA), top-right desktop / bottom mobile, 3s + 200ms exit with the design easing inside the 200–300ms band, 8px fade-up, `motion-reduce:animate-none`, max 3 enforced, `role="status"` + `aria-live="polite"` region mounted from first paint, `z-60` above the z-50 header/dialogs, positioned clear of the WhatsApp float and mobile conversion bar.
- **Focus ring:** zero-specificity `:where(...)` base rule (champagne-dark ≈3.75:1 on white — passes the 3:1 non-text minimum; ≈5.2:1 on ink) so component `focus-visible:outline-ink`/`outline-white` utilities override correctly; accent/iconDark get white rings on dark surfaces.
- **Scrollbar scoping:** `.admin-scroll*` appears only in `admin-shell.tsx`, so public pages are untouched; `html:has(.admin-scroll)` confines root-scrollbar styling to admin routes.
- **Shared saved state:** gallery now drives `useSavedVehicles` (same hook as quick-actions/favourite-toggle, cross-component sync via the change event) — resolves Vehicle-Detail audit MEDIUM #3.
- **Boundaries/dep/copy:** `ToastProvider` is the only new client boundary; public layout, pages and both `loading.tsx` files stay Server Components; `package.json`/lockfile untouched (no new deps); no API/server/action changes; faq/admin-shell/button diffs are className-only — no displayed copy or mock data changed.

### Verdict

**PASS WITH FINDINGS.** No CRITICAL or HIGH issues — 1 MEDIUM (declare or drop the `notFound()` routing change in `vehicles/[id]/page.tsx`) and 4 LOW. The toast, skeletons, focus ring and scrollbar utilities meet DESIGN.md/AGENTS.md; none of the findings block merge.

---

## Phase 6 micro-interactions — 2026-12-01

Companion pass to the "(fresh audit)" section above. Read-only audit of the Phase 6 micro-interaction changes, re-verified at HEAD `404e9e0` (the Phase 6 diff landed in `773e155`; `404e9e0` closed several earlier LOWs mid-audit — those are marked RESOLVED below). Scope audited: `toast-provider.tsx`, `(public)/layout.tsx`, `favourite-toggle-button.tsx`, `vehicle-quick-actions.tsx`, `vehicle-gallery.tsx` + `vehicles/[id]/page.tsx`, `skeleton.tsx`, `vehicle-card-skeleton.tsx`, both `loading.tsx` files, `tailwind.config.ts`, `admin-shell.tsx`, `button.tsx`, `faq/page.tsx`. No source files were modified by this auditor.

### Findings

| # | Severity | File | Line(s) | Rule Violated | Description | Status |
|---|----------|------|---------|---------------|-------------|--------|
| 1 | MEDIUM | src/components/shared/toast-provider.tsx | 26, 77-89, 103-113 | AGENTS.md §5 (shared code is domain-agnostic) | The shared toast API hard-codes the saved-vehicles domain: `type ToastVariant = "saved" \| "removed"`, `Heart`/`HeartOff` icons, and `variant = "saved"` as the default. AGENTS.md §5 requires `components/shared/` to stay domain-agnostic, so any future non-save toast must either fake a save variant or render a heart by default. Pass the icon (or none) in from the caller, or keep the provider neutral. | OPEN |
| 2 | MEDIUM | src/components/shared/favourite-toggle-button.tsx; src/features/vehicles/components/vehicle-quick-actions.tsx; src/features/vehicles/components/vehicle-gallery.tsx | 28-35; 24-31; 44-51 | AGENTS.md §7 (DRY after the third repetition) | The identical save-toggle handler (`showToast(saved ? "Removed from Saved Vehicles" : "Added to Saved Vehicles", saved ? "removed" : "saved"); toggleSaved(vehicleId)`) now exists in three files — the extraction threshold has been reached. Extract a shared hook so the message, variant and ordering cannot drift between the card, the sidebar and the gallery. | OPEN |
| 3 | LOW | src/app/(public)/layout.tsx | 11-12 | AGENTS.md §7 (comments must be accurate) | Comment states "ToastProvider is the only client boundary here; header, main and footer stay Server Components", but `site-header.tsx:1`, `cookie-banner.tsx:1` and `scroll-reveal-observer.tsx:1` are all `"use client"`. It is the only *new* client boundary of this change — correct the wording. | OPEN |
| 4 | LOW | tailwind.config.ts; src/components/layout/admin-shell.tsx | config 93 vs 114-116; shell 133, 168 | Design system consistency (cross-browser) | `.admin-scroll-dark` is applied without `.admin-scroll`, so Firefox receives `scrollbar-color` but not `scrollbar-width: thin` (that rule only ships on `.admin-scroll`, config line 93), and the `html:has(.admin-scroll)` root-scrollbar scoping does not cover the dark variant. The WebKit path is complete. Fold the width into `.admin-scroll-dark` or require both classes. | OPEN |
| 5 | LOW | src/app/(public)/vehicles/[id]/loading.tsx | 27 | Fidelity (comment claims "mirrors the real grid") | Thumbnail skeleton is `grid grid-cols-4` with 4 blocks; the real strip is `grid grid-cols-5` with 5 thumbs (`vehicle-gallery.tsx:106`, five angles in `detail-mocks.ts:53-77`), so the row reflows from 4 to 5 columns when the route resolves. | OPEN |
| 6 | LOW | src/components/shared/toast-provider.tsx vs src/components/shared/cookie-banner.tsx | toast 123; banner 39 | Responsive / overlapping fixed UI (needs browser check) | On a first mobile visit the cookie consent sheet (`fixed bottom-0 z-40`, `p-6`, three wrapping buttons ≈200px tall) sits below a toast pinned at `bottom-24` (96px, `z-toast` 60), so a save toast fired while the banner is up would draw over the consent buttons. Not reproducible without a browser run — confirm at 360px on a fresh profile. (The mobile conversion bar, `bottom-0 z-50` ≈68px, clears the toast by ~28px — no conflict there.) | OPEN |

**Already logged elsewhere (not duplicated):** the `notFound()`/Zod route-boundary change in `vehicles/[id]/page.tsx` is recorded as MEDIUM #1 of the "(fresh audit)" section above; the fixed 3s auto-dismiss / no-close-button timing point is its LOW #3. This auditor concurs with both.

**Fixed mid-audit by `404e9e0` (findings in the first draft of this pass, now RESOLVED):** distinct `Heart`/`HeartOff` toast icons per variant (`toast-provider.tsx:77-89`) so add and remove no longer look identical; sr-only `role="status"` "Loading vehicles" / "Loading vehicle details" announcements added to both `loading.tsx` roots, which previously were `aria-hidden` with no AT notice.

### Verified clean (no issue)

- **Design tokens:** zero arbitrary Tailwind values and zero hard-coded hex in any audited file (grep); the only hex in `tailwind.config.ts` is the token table itself (AGENTS.md §6). New utilities reference existing CSS vars — `--champagne-dark`, `--stone` and `--mist` confirmed in `globals.css:11-15`.
- **Toast spec (DESIGN.md §4 / §3.4):** ink bg + white text (≈17:1), top-right desktop / bottom mobile, 3000ms hold + 200ms exit inside the 200–300ms band with the `cubic-bezier(0.22, 1, 0.36, 1)` easing, maximum 3 stacked, `role="status"` + `aria-live="polite"` region mounted from first paint, `z-toast` (60) above the z-50 header and dialogs, `motion-reduce:animate-none`, champagne icon on ink ≈7:1 and `aria-hidden`.
- **Focus ring:** the zero-specificity `:where(...)` base rule emits `outline: 2px solid var(--champagne-dark); outline-offset: 2px` — ≈3.75:1 on white/ivory, passing the 3:1 non-text minimum; component `focus-visible:outline-ink` / `focus-visible:outline-white` utilities override it (verified with `tailwind-merge`: ink is dropped in favour of white on accent/iconDark), and those white rings sit 2px off the button against the dark section background (DESIGN.md §4). No `focus:outline-none` remains anywhere in `src/`.
- **Skeletons / loading:** `aria-hidden` on the visible placeholder trees, `motion-reduce:animate-none` on the pulse, `bg-slate/10` token-only, sr-only status line present; both `loading.tsx` files and `faq/page.tsx` remain Server Components (no `"use client"`).
- **Scrollbar scoping:** `.admin-scroll*` appears only in `admin-shell.tsx` (3 matches) — public pages are untouched; `html:has(.admin-scroll)` confines root-scrollbar styling to admin routes.
- **Shared saved state:** gallery, quick-actions and favourite-toggle all drive `useSavedVehicles` plus the shared toast (exactly 3 `showToast` call sites, all inside the `(public)` layout where `ToastProvider` mounts; zero admin usage), so the gallery heart and sidebar Save can no longer disagree — resolves Vehicle-Detail audit MEDIUM #3 (duplicate saved states).
- **Constraints:** no new dependencies (`package.json` and `pnpm-lock.yaml` untouched by `773e155`/`404e9e0`); no API, server-action, schema or route additions (only the already-logged public-page `notFound()` hardening); Server Component boundaries intact (client leaves: toast-provider, gallery, quick-actions, favourite-toggle); `prefers-reduced-motion` honoured for all new motion; no displayed copy, mock data or business facts changed — the only new strings are the two save toasts and the two sr-only loading announcements.

### Verification

- `pnpm lint` ✔ "No ESLint warnings or errors"
- `pnpm typecheck` ✔ `tsc --noEmit` clean
- Tailwind CLI compile ✔ (5.1s): `z-toast`, `animate-toast-in`/`animate-toast-out` + the `toast-in` keyframes, `sr-only`, `motion-reduce:animate-none`, `.admin-scroll-dark` and the base `:focus-visible` rule all emit
- Not run: `pnpm build`, `pnpm test`, browser/breakpoint QA (findings 5–6 need a real viewport)

### Scope notes

- `docs/design/vehicle-detail.json` was **not** changed by this auditor. The working-tree edit observed earlier (renaming the `local` image fields to the on-disk WebP names, plus one `_provenance` sentence) was made by another agent and committed in `773e155` (author TheDon); it is documentation-only with no UI impact.
- Phase 5 (`33ad645`) was separately re-verified as clean: token-only size/gap/padding fixes, no new CRITICAL or HIGH issues; the open CRITICAL (missing Privacy Policy route) and all prior rows remain recorded above under "Active Issues".
- This auditor created and then deleted one untracked scratch file, `docs/qa/.phase5-review.tmp` (a `git show 33ad645` dump). No source file was modified.

### Verdict

**PASS WITH FINDINGS.** No CRITICAL or HIGH issues — 2 MEDIUM (saved-vehicles domain leaking into the shared toast provider; the third copy of the save-toggle handler) and 4 LOW. The toast, skeletons, focus ring, scrollbar utilities and saved-state unification meet DESIGN.md and AGENTS.md; nothing blocks merge.

## Global utilities — favicon, scroll-to-top, WhatsApp icon — 2026-12-01

Scope: `public/favicon.ico`, `public/apple-touch-icon.png`, `src/app/layout.tsx`, `src/app/(public)/layout.tsx`, `src/components/shared/{scroll-to-top,whatsapp-icon,whatsapp-float,toast-provider}.tsx`. Read-only audit; no source file modified.

**Verified**
- Favicon (binary parse): ICONDIR `reserved=0, type=1, count=3`; entries 16/32/48 at 32bpp, offsets 54/401/1204 contiguous, sizes sum exactly to file size 2618; each entry is a PNG (sig, IHDR dims match entry, all CRCs valid, chunks parse to exact length). Real multi-resolution icon. ✔
- `apple-touch-icon.png`: PIL reports 180x180, mode RGB (no alpha channel → fully opaque), corner pixel (11,11,12) = ink #0B0B0C. ✔
- `src/app/layout.tsx:24-27`: `icons: { icon, apple }` matches Next.js 14 `Metadata` type (string allowed). Root layout stays a Server Component (no `"use client"`). ✔
- `scroll-to-top.tsx:37-38`: hidden state `aria-hidden` + `tabIndex={-1}` is the axe-legal combination; `aria-label="Back to top"` unique (1 match in `src`); global focus ring from `tailwind.config.ts:84-87` (`button:focus-visible`, champagne-dark 2px) covers it; `size-12` = 48px ≥ 44px touch target. Reduced motion: `motion-reduce:transition-none`, `motion-reduce:translate-y-0`, and `matchMedia` → `behavior:"auto"` (lines 29, 43). Initial state `false` on server and client → no hydration mismatch. ✔
- `whatsapp-icon.tsx`: 24x24 viewBox, `fill="currentColor"`, `aria-hidden`, `focusable="false"`. `whatsapp-float.tsx:10-15`: real `siteConfig` href, `target="_blank"`, `rel="noopener noreferrer"`, `aria-label="Chat on WhatsApp"` (unique), champagne-on-ink tokens. ✔
- Tokens: grep for hex colours / `style={{` across `src/**/*.tsx` → no matches; `#0B0B0C` exists only inside the generated PNG. All classes are tokens (`bg-ink`, `text-champagne`, `size-12/14`, `bottom-4/20/36`, `shadow-lg`, `z-40`). ✔
- Stacking: scroll-to-top 80–128px vs WhatsApp float 16–72px (8px gap); toast `bottom-36` = 144px+ (16px clearance); conversion bar `py-3`+content ≈ 69px top edge, `z-50`, `lg:hidden` (≈11px clearance). No real overlap. ✔
- Boundaries/scope: only `scroll-to-top.tsx` adds `"use client"`; `git status` shows exactly the 8 listed files, no `package.json`, no API/schema/route changes, no copy or mock data edits; toast diff is the single `bottom-36` className line. ✔

**Findings**
- LOW — `src/components/shared/scroll-to-top.tsx:9`: comment says "WhatsApp float (bottom-20)"; the WhatsApp float is `bottom-4` and the scroll button is `bottom-20`. Misleading comment only.
- LOW — `scroll-to-top.tsx:37-38`: if the button holds focus and the visitor scrolls back above 400px, focus stays on a now-`aria-hidden` element until focus moves. Edge case; consider `blur()` on hide.
- LOW — `cookie-banner.tsx:39`: mobile banner (`fixed inset-x-0 bottom-0 z-40`, rendered after) covers both floats while visible on first visit. Pre-existing pattern (WhatsApp float already behaved this way); transient until dismissed.
- LOW — conversion-bar clearance is only ≈11px; if that bar's content grows past 80px tall it will cover the scroll button (`z-50` > `z-40`). No overlap today.

**Verification:** `pnpm lint` → `next lint` ✔ "No ESLint warnings or errors" (exit 0); `pnpm typecheck` → `tsc --noEmit` clean (exit 0). Not run: `pnpm build`, browser QA.

**Verdict: PASS WITH FINDINGS** — no CRITICAL/HIGH/MEDIUM; 4 LOW, none blocking.

---

## Contact CTA removal — 2026-12-01 (commit `f444dfe`)

Read-only audit of "Remove contact immediate-assistance block": `src/app/(public)/contact/page.tsx` (modified) and `src/features/contact/components/contact-cta.tsx` (deleted). No source files were modified by this auditor.

### Findings

| # | Severity | File | Line(s) | Rule Violated | Description | Status |
|---|----------|------|---------|---------------|-------------|--------|
| 1 | LOW | src/app/(public)/contact/page.tsx:22; src/features/contact/components/contact-faq.tsx:31 | — | Design Tokens / Spacing (pre-existing) | Both sections use `py-12 sm:py-16` (48/64px) instead of DESIGN.md Section 3.3's section padding 56/72/96px. Pre-existing — this commit did not touch either line (diff shows only import/comment/CTA removal); logged now because the contact composition was in scope. | OPEN (pre-existing — not introduced by `f444dfe`) |
| 2 | LOW | DESIGN.md Screen 5 vs src/app/(public)/contact/page.tsx | — | Design / Screen Specification (spec divergence) | DESIGN.md Screen 5 still specifies "Below: 4 quick FAQs **and a WhatsApp CTA**"; the removed "Immediate Assistance" band (WhatsApp + Call buttons) was that CTA, so the implementation now diverges from the written spec. The commit is owner-authored (TheDon) and the global WhatsApp float (DESIGN 5.3) plus the WhatsApp contact card remain, so the intent looks deliberate. `DESIGN.md` is owner-only per AGENTS.md Section 19 — updating the spec line is OUT OF SCOPE for the frontend agent. | OPEN (owner decision — DESIGN.md edit out of scope for agents) |

### Verified clean (no issue)

- **No leftover references (check 1):** repo-wide grep for `ContactCta`, `contact-cta`, "Immediate Assistance", "Prefer a direct conversation" → zero code matches; only historical mentions in `Edits.md` (changelog, not code). No barrel/index files exist in `src/features/contact/` (glob: exactly the 4 remaining component files). No test files exist anywhere in the repo (`tests/` empty; no `*.test.*`/`*.spec.*`), so no test imports break. The `ghostWhite` button variant used by the deleted component is still used by `about-cta.tsx:28`, `collection-panels.tsx:144`, `hero-section.tsx:70` — not orphaned.
- **No spacing/layout gaps (check 2):** the CTA was a self-contained `<section>` with its own `py-12 sm:py-16` padding, so removing it leaves no orphaned margin. Composition stacks cleanly: hero (`py-16 sm:py-24`, `border-b border-graphite`) → ivory form+details section (`bg-ivory py-12 sm:py-16`, page.tsx:22-27) → white FAQ section (`bg-white py-12 sm:py-16`, contact-faq.tsx:31) → footer. No double-padding, no empty wrapper, no dead `<div>`/`<section>`.
- **Design tokens (check 3):** page.tsx contains only token classes (`bg-ivory`, `py-12`, `sm:py-16`, `max-w-7xl`, `grid-cols-1`, `gap-8`, `lg:gap-12`, `px-4 sm:px-6 lg:px-8`, `lg:grid-cols-2`); grep for arbitrary values (`[…]`) and hex colours in the contact page and all four remaining contact components → zero matches. The pre-removal `bg-graphite`/champagne band left with the deleted file.
- **Semantic HTML / headings (check 4):** page returns a fragment of three `<section>`s; the single `<main>` landmark comes from `(public)/layout.tsx:23` (no nested landmark). Heading order is valid: `h1` "Contact Us" (contact-hero.tsx:41) → `h2` "Send us a message" (contact-form.tsx:22) → `h3` map block (contact-details.tsx:93) → `h2` "Quick FAQs" (contact-faq.tsx:37) → `h3` per question (contact-faq.tsx:51) — no skipped levels, one `h1` per page. `<form noValidate>` with visible `<label htmlFor>` on every field, `aria-invalid`/`aria-describedby` error wiring on the phone field, zero-JS `<details>/<summary>` accordions, `aria-hidden` icons with `strokeWidth={1.5}` all intact.
- **Dead code / comments (check 5):** the section-list comment (page.tsx:13-15) was updated to "Sections: hero, form + contact cards and map block, quick FAQs." and matches the actual composition exactly. The deleted file's comment went with it; no commented-out code, no unused imports remain (targeted `npx eslint` on the page + 4 contact components: exit 0, no warnings).
- **Routing/metadata (check 6):** `export const metadata` (title/description) byte-identical before and after the commit (diff confirms only import line, comment lines, and `<ContactCta />` changed). Route file path untouched; no redirects, links or nav entries pointed at the removed block.

### Verification

- Targeted `npx eslint "src/app/(public)/contact/page.tsx" "src/features/contact/components/*.tsx"` → exit 0, clean.
- `pnpm lint` → passes ("no errors"; 1 pre-existing `react-hooks/exhaustive-deps` warning in `header-search-modal.tsx` — out of this change's scope).
- `pnpm typecheck` → clean (`tsc --noEmit` exit 0).
- `pnpm test` → not run this pass: repo has no unit test files (known, per 2026-11-30 log).
- Not run: `pnpm build`, browser/breakpoint QA (no visual change beyond removing a bottom band; static composition review only).
- **Concurrency note:** during this audit another agent was actively editing the working tree (23 modified/untracked files, e.g. `vehicle-dossier.tsx`, `vehicles/[id]/page.tsx`, new `src/lib/dashboard.ts`). Transient lint/typecheck failures observed mid-run came from those in-progress edits (e.g. `TS2741` missing `vehicle` prop, `TS2459` unexported helpers in `src/lib/dashboard.ts`) and cleared on the final runs above. None involved the contact files or commit `f444dfe`; those out-of-scope files are the other agent's lane per AGENTS.md Section 4.

### Verdict

**PASS.** No CRITICAL or HIGH findings. The removal is clean: zero dangling references, no layout gaps, token-only classes, semantic structure and heading order intact, comment accurate, metadata/routing untouched. The 2 LOW rows above are pre-existing spacing and an owner-owned spec line — neither blocks the change.

---

## Phase 4b public lead-capture forms — 2026-12-02 (uncommitted working-tree edits)

Read-only audit of the three forms wired to backend server actions: `src/features/contact/components/contact-form.tsx`, `src/features/trade-in/components/trade-in-form.tsx`, `src/features/booking/components/booking-form.tsx`. Cross-checked against `src/features/{contact,trade-in,booking}/{schemas,actions}.ts`, `src/components/shared/consent-gate.tsx`, `src/server/validation.ts`, `src/server/action-contract.ts`, `src/lib/vehicles.ts`, `src/app/(public)/vehicles/[id]/page.tsx`, `docs/TASKS.md` (Phase 4b DONE note). No source files were modified by this auditor.

### Verdict

**PASS WITH FINDINGS.** 0 CRITICAL, 1 HIGH, 2 MEDIUM, 3 LOW/INFO. `pnpm typecheck` and `pnpm lint` both pass in this session.

### Findings

| # | Severity | File | Line(s) | Rule Violated | Description | Status |
|---|----------|------|---------|---------------|-------------|--------|
| 1 | HIGH | src/features/booking/components/booking-form.tsx | 149 | Correctness / data contract | `vehicleId: params.id ?? ""` sends the **route slug** as `vehicleId`. The `/vehicles/[id]` param is a slug (`page.tsx` resolves via `getVehicleBySlug`; `vehicleIdSchema` in `booking/schemas.ts` allows `[a-z0-9-]{1,120}`, so a slug passes `recordId` validation), but `submitBooking` then does `prisma.vehicle.findUnique({ where: { id } })` against PKs of the form `veh_001`. The lookup always misses, `isRecordNotFoundError` maps to "That vehicle is no longer listed.", and **every booking submitted from a real vehicle detail page fails**. No slug→id resolver exists (`src/lib/vehicles.ts` only exports `getVehicleBySlug`). Fix requires either a slug lookup in the action (backend handoff — `actions.ts` is backend-owned per AGENTS.md Section 4) or resolving slug→id before submit. | OPEN |
| 2 | MEDIUM | contact-form.tsx, trade-in-form.tsx, booking-form.tsx | contact 255, trade-in 171, booking 175 | Accessibility / focus management | On success the form is replaced by `<article role="status">` with no focus move. `role="status"` announces politely, but keyboard focus is left on the removed submit button (falls to `<body>`), so keyboard/SR users lose their place and receive no focused confirmation. Should move focus to the success container (e.g. `tabIndex={-1}` + `.focus()`), or render the success panel alongside rather than replacing the form's focus context. | OPEN |
| 3 | MEDIUM | contact-form.tsx | 56-58, 249 | Consistency / UX (pending state) | `ConsentGate` renders the submit button and only honours `disabled={!agreed}` — it has no `pending` prop. The contact form guards double-submit with `if (pending) return`, but the button stays visually enabled and shows no pending feedback while the action runs, unlike trade-in (`disabled={!agreed \|\| pending}`) and booking (same). Comment at line 56 documents the limitation; either extend `ConsentGate` with a `pending` prop or accept the deviation knowingly. | OPEN |
| 4 | LOW | booking-form.tsx | 204-205 | React correctness | `extraMessages.map((message) => <p key={message}>)` keys on message text — duplicate backend field-error messages would collide and React would warn/drop one. Key on field name (`Object.entries(fieldErrors)` already provides it) instead. | OPEN |
| 5 | LOW | contact-form.tsx, trade-in-form.tsx, booking-form.tsx (consent links) | consent gate usage | Routing (pre-existing) | All three consent lines link to `/privacy`, but the page lives at `/privacy-policy` with no redirect — link 404s. Cross-references the existing CRITICAL completeness row in Active Issues (privacy-policy page row); same root cause, surfaced here because the forms are new link sources. | OPEN (dup of Active Issues privacy row) |
| 6 | INFO | contact-form.tsx, trade-in-form.tsx | — | Data contract (documented) | Contact `vehicle`/`interest` and trade-in `intent_type`, `transmission`, `fuel`, `condition`, `photos`, etc. are collected by the UI but not sent (schemas are `.strict()`). Documented gaps in `docs/TASKS.md` Phase 4b note and in the schema comments — not defects, recorded for completeness. | INFO (documented in TASKS.md) |

### Verified clean (no issue)

- **Design tokens (check 2):** grep for arbitrary Tailwind values (`[...]`) and hex colours in all three files → zero matches. Classes are token-based (`bg-ivory`, `text-champagne-dark`, `border-stone`, `bg-danger/10`); `has-[:checked]`/`peer-checked` patterns match repo conventions.
- **Accessibility wiring (check 4):** every input has a visible `<label htmlFor>`; `renderFieldErrors` sets matching `id` + `aria-describedby` + `aria-invalid` in all three forms; trade-in groups use `<fieldset>/<legend>`; consent checkbox is labelled (`name="consent"` bound); icons are `aria-hidden`; errors use `role="alert"`/`role="status"` with text (never colour alone).
- **Routing/imports (check 3):** all imports resolve (`ConsentGate`, `submitEnquiry`/`submitSellSubmission`/`submitBooking`, schemas); `pnpm typecheck` exit 0; `pnpm lint` clean in this session.
- **React correctness (check 5):** all three guard `if (pending) return` before dispatch; state updates are functional; no hook-order issues; consent gating (`disabled={!agreed}`) present on all three submit paths.
- **Semantic HTML (check 1):** forms use `<form noValidate>`, success states use `<article role="status">`, no div-soup landmarks; single `<main>` comes from `(public)/layout.tsx`.
- **Contract match (check 6):** payloads match `.strict()` Zod schemas field-for-field; unsent fields are the documented gaps in Finding 6, not silent drops.

### Verification

- `pnpm typecheck` → exit 0.
- `pnpm lint` → exit 0 ("No ESLint warnings or errors").
- `pnpm test` / `pnpm build` → not run this pass (no test files in repo; audit is read-only static review).
- Not run: browser/breakpoint QA (one-shot static audit; no verification round).

### Verdict detail

The wiring is well-structured — validation, consent gating, pending guards and error rendering are consistently applied. Finding 1 (slug sent as `vehicleId`) is the one functional blocker: the booking form cannot succeed against real data until slug→id resolution is handled (likely a backend handoff, since `booking/actions.ts` is backend-owned). Findings 2-3 are a11y/UX polish; 4-5 are low-risk correctness/hygiene; 6 is documented, not a defect.
