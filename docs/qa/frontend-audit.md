# Frontend QA Audit Log
Date: 2026-11-29
Rules source: `AGENTS.md` and repository-root `DESIGN.md` were read; `docs/design/DESIGN.md` is not present.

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
| src/features/home/components/trust-strip.tsx; src/app/(public)/compare/page.tsx; src/app/(public)/saved-vehicles/page.tsx; src/app/(public)/track/page.tsx; src/app/(public)/book-viewing/page.tsx; src/features/about/components/about-hero.tsx; src/features/contact/components/contact-hero.tsx | 14; 225; 101; 51; 54; 30; 31 | Design Tokens / Spacing | Section vertical padding still outside DESIGN.md 3.3's 56/72/96px: `py-10 sm:py-12` (40/48), `py-12` (48), `py-16` (64), `py-14 sm:py-16` (56/64), `py-16 lg:py-24` (64/96), and `py-16 sm:py-24` (64/96) on the About/Contact heroes (changed by Phase 2 from `py-14 sm:py-16`). | OPEN (low — pre-existing except the two heroes) |
| ~96 files under src/app/(public), src/components, src/features (grep) | — | Design Tokens / Spacing; Icon sizing | Off-scale spacing classes remain codebase-wide outside the Phase 2 files (e.g. `gap-1.5`, `px-2.5`, `px-3.5`, `py-1.5`, `gap-2.5`, `px-5`, `gap-10`), plus ~189 `size-4` (16px) usages vs DESIGN.md 3.5's 20–24px icons (one of which is a checkbox input, not an icon). Phase 2 fixed only the instances named in the rows above. | OPEN (low — pre-existing, not introduced by Phase 2) |
| src/components/shared/vehicle-card.tsx:50,68,105; src/features/home/components/body-type-tiles.tsx:27; src/features/home/components/trust-strip.tsx:21; src/features/home/components/collection-panels.tsx:34; src/features/about/components/about-team.tsx:56; src/features/about/components/about-values.tsx:56; src/components/shared/section-header.tsx:53,56 | — | Design / Motion | Phase 2 adds hover lifts (`hover:-translate-y-1` / `-translate-y-0.5`) and an animated underline/arrow that are not in DESIGN.md 3.4's allowed-motion list nor the Section 4 vehicle-card hover spec (zoom, border, shadow). All are `motion-safe`/`motion-reduce` guarded. The 2026-11-30 working tree adds two more instances in `vehicle-card.tsx`: the "View details" button lifts on `group-hover:-translate-y-1` (line 105) and the favourite button rests offset at `lg:translate-y-1` before sliding on hover (line 68). | OPEN (low — needs design-owner confirmation) |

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

### 2026-11-30 audit — latest UI commit (`e9af798`)
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/app/(public)/sell-or-trade/page.tsx | 78 | Design Tokens / Spacing | The section uses `py-12 sm:py-16 lg:py-20` (48/64/80px), rather than the DESIGN.md Section 3.3 section padding of 56/72/96px. Similar page wrappers use this spacing at `request-vehicle/page.tsx:23`, `track/[id]/page.tsx:28`, `vehicles/page.tsx:29`, `vehicles/[id]/book/page.tsx:28`, and `vehicles/[id]/reserve/page.tsx:27`. | RESOLVED — re-verified 2026-11-30 (commit `d176f00`): all six named instances now use `py-14 sm:py-18 lg:py-24` (56/72/96px), the pattern is adopted across the public feature sections, `spacing: { 18: "72px" }` was added to `tailwind.config.ts:45`, and the compiled CSS was checked with the Tailwind CLI (`.sm\:py-18 { padding-top: 72px }`). Residual off-spec paddings elsewhere are tracked in the Phase 2 re-verification table above. |
| src/components/layout/site-footer.tsx | 47, 55, 69, 72, 94, 105, 123, 126; src/components/shared/status-badge.tsx | Design Tokens / Spacing | Recent changes introduce spacing values outside the DESIGN.md Section 3.3 scale, including `gap-1.5`/`py-1.5` (6px), `px-2.5`/`mb-2.5`/`gap-2.5` (10px), `px-3.5` (14px), and footer `pb-5` (20px). The status badge also uses `gap-1.5` and a `size-1.5` dot. Latest commit adds `gap-10` (40px) to `track/[id]/page.tsx:41` and dashboard layout gaps at `admin/dashboard/page.tsx:24,30`. | RESOLVED (named instances) — re-verified 2026-11-30: footer `py-1.5`→`py-2`, `gap-1.5`→`gap-2`, `mb-2.5`→`mb-3`, `pb-5`→`pb-6`, `gap-2.5`→`gap-3`; status badge `gap-1.5`→`gap-2` and `size-1.5`→`size-2`; `track/[id]:41` and `admin/dashboard:24,30` `gap-10`→`gap-8`. Similar off-scale classes remain in other files — see the Phase 2 re-verification table. |
| src/components/layout/site-footer.tsx | 113, 128, 136, 145, 150 | Design Tokens / Icon sizing | The latest footer change reduces social and contact icons to `size-4` (16px), below DESIGN.md Section 3.5's 20–24px icon size. | RESOLVED — re-verified 2026-11-30: footer social and contact icons are now `size-5` (20px) at `site-footer.tsx:113,128,136,145,150`, within DESIGN.md Section 3.5's 20–24px. 16px `size-4` icons remain elsewhere — see the Phase 2 re-verification table. |

Semantic HTML review of the latest UI commit: no new semantic HTML violations identified. The mobile admin navigation uses a native `<details>/<summary>` disclosure, and the cookie-policy table is wrapped for horizontal overflow.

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
