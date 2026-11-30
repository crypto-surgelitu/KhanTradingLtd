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
| src/features/about/components/about-hero.tsx:30-35; src/features/contact/components/contact-hero.tsx:31-36 | Design / Screen Specification | About and Contact now use full-bleed slideshow imagery, while DESIGN.md Screens 4 and 5 specify compact ink-background page heroes. | OPEN |
| src/features/shared/components/scroll-reveal-observer.tsx | 7-46 | Design Tokens / Styling | Component injects CSS through a `<style>` element and hard-codes motion values, including 4px/-4px transforms, 280/250/220ms durations, stagger delays, and a 0.985 scale. This conflicts with AGENTS.md Section 6's no inline styles/CSS-in-JS and token-only styling rules, and DESIGN.md Section 3.4's limited motion treatments. | OPEN |

### 2026-11-30 audit — latest UI commit (`e9af798`)
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/app/(public)/sell-or-trade/page.tsx | 78 | Design Tokens / Spacing | The section uses `py-12 sm:py-16 lg:py-20` (48/64/80px), rather than the DESIGN.md Section 3.3 section padding of 56/72/96px. Similar page wrappers use this spacing at `request-vehicle/page.tsx:23`, `track/[id]/page.tsx:28`, `vehicles/page.tsx:29`, `vehicles/[id]/book/page.tsx:28`, and `vehicles/[id]/reserve/page.tsx:27`. | OPEN |
| src/components/layout/site-footer.tsx | 47, 55, 69, 72, 94, 105, 123, 126; src/components/shared/status-badge.tsx | Design Tokens / Spacing | Recent changes introduce spacing values outside the DESIGN.md Section 3.3 scale, including `gap-1.5`/`py-1.5` (6px), `px-2.5`/`mb-2.5`/`gap-2.5` (10px), `px-3.5` (14px), and footer `pb-5` (20px). The status badge also uses `gap-1.5` and a `size-1.5` dot. Latest commit adds `gap-10` (40px) to `track/[id]/page.tsx:41` and dashboard layout gaps at `admin/dashboard/page.tsx:24,30`. | OPEN |
| src/components/layout/site-footer.tsx | 113, 128, 136, 145, 150 | Design Tokens / Icon sizing | The latest footer change reduces social and contact icons to `size-4` (16px), below DESIGN.md Section 3.5's 20–24px icon size. | OPEN |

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
