# Master QA Report — KHANS TRADING Ltd

**Date:** 2026-12-05
**Auditor:** Frontend Agent (read-only end-to-end audit)
**Build under test:** production build (`pnpm build` → `pnpm start`, `http://localhost:3000`), working tree at 2026-12-05 16:30
**Method:** real browser click-through (Playwright MCP, headless Chromium) at 360 / 768 / 1280 px, real form submissions with real data, live staff login, static source review, live HTTP probing. **No `src/**` file was modified by this audit.**
**Write scope honoured:** `docs/qa/master-qa.md`, `docs/TASKS.md`, `Edits.md` only.

---

## Scorecard

| # | Phase | Area | Result | Evidence headline |
|---|-------|------|--------|-------------------|
| 1 | Discoverability | sitemap, robots, metadata, JSON-LD | **Pass with gaps** | 40 sitemap URLs, zero `/staff`·`/admin`; canonical + per-page metadata on all checked pages; **no OG image anywhere**; `docs/ARCHITECTURE.md` missing |
| 2 | Public journey | 7 forms + browse/detail flows | **FAIL** | Reserve OK `RES-4A2035`; **Request-a-Vehicle dead submit (P0)**; **Track static demo (P0)**; Contact/Booking blocked by Turnstile; Sell blocked by rate-limit collision |
| 3 | Staff portal | gate, login, auth bypass, submit reflection | **Pass** | PIN gate OK, login → `/staff/dashboard`, 6/6 staff routes redirect for fresh context, `RES-4A2035` visible in Deals + Customers + Payments |
| 4 | Staff sweep | all `/staff/*` screens | **Pass** | 11/11 HTTP 200, correct `<h1>`, 0 console errors; **Reservations tab hard-coded empty** |
| 5 | Performance | paint + payloads | **Mixed** | Home FCP **172 ms**, DCL 112 ms; staff FCP **2.5–4.1 s**; `/staff/inventory` HTML **290 KB**; home HTML 383 KB raw / 39 KB gzip |
| 6 | UI/UX premium feel | vs `DESIGN.md` | **FAIL** | champagne-dark eyebrow on white **3.75:1 (AA fail)**; Nairobi/Mombasa copy conflict; hero is a 5-slide autoplay carousel vs spec "one static hero"; broken BMW X5 image |
| 7 | Security (light) | bundle, guard, bypass, PII | **Pass with findings** | no secrets in client bundle; staff gate constant-time + rate-limited; auth bypass blocked; **rate-limit key collision across forms**; PII lands in URL query strings |

**Verification (run this session, real exit codes):**

| Command | Exit | Output |
|---|---|---|
| `pnpm lint` | **0** | `✔ No ESLint warnings or errors` |
| `pnpm typecheck` | **0** | `tsc --noEmit` clean |
| `pnpm test --run` | **0** | `4 passed (4) · Tests 59 passed (59)` |
| `pnpm build` | **0** | 32 routes generated, `First Load JS shared by all 87.4 kB`, `Middleware 89.5 kB` |

---

## Verdict

**NOT READY for launch.** Two public conversion paths are non-functional end-to-end (Request-a-Vehicle and Track Your Purchase both discard user input), one form family cannot be verified because the anti-bot widget never issues a token in this environment, and a rate-limit key collision silently blocks the Sell/Trade-in path after unrelated form activity. The staff portal, auth model, browse/filter/detail UX and home-page performance are genuinely strong and should not be reworked.

**Launch blockers: 2 (P0).** **High: 10 (P1).** **Medium: 8 (P2).** **Low: 5 (P3).**

---

## Findings by phase

### Phase 1 — Discoverability

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P2 | No Open Graph / Twitter card image on any page | `src/lib/seo.ts` metadata defaults | Home, Vehicles, detail, About, Contact, FAQ all render `og:image` absent; social shares will be imageless | frontend |
| P2 | Canonical URLs resolve to `http://localhost:3000` | `.env.local` → `NEXT_PUBLIC_SITE_URL` | Rendered `<link rel=canonical href="http://localhost:3000/...">`. Value not printed. Env-only, not a code defect — must be the production domain before launch | owner |
| P3 | `docs/ARCHITECTURE.md` does not exist | repo root | `ls docs/` shows no `ARCHITECTURE.md`; AGENTS.md Section 14 lists it as a shared doc | shared |

**Passing (verified):** `sitemap.xml` = 40 URLs with zero `/staff`/`/admin` entries; `robots.txt` disallows `/staff` and `/admin`; per-page `metadata` + canonical present; JSON-LD renders `AutoDealer` (home/about), `Car` + `BreadcrumbList` (detail), `FAQPage` (home); favicon and apple-touch-icon present.

---

### Phase 2 — Public journey (real submissions)

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| **P0** | **Request-a-Vehicle form has no submit handler.** Clicking "Submit Sourcing Request" performs a plain **GET navigation**: the page reloads to `/request-vehicle?request-make=Toyota&model=RAV4&...&name=&phone=&email=&consent=on`. Nothing is persisted, no reference is issued, no success state appears, the form re-renders. `REQ-2024-SRC-449` on the page is static text, not a real reference. | `src/features/request/components/request-form.tsx` (`<form noValidate>`, no `action`/`onSubmit`; TODO comment in source) | URL after submit carries all field values; `success:false`, `stillForm:true`, no server call in the network log | frontend (+ backend for the action contract) |
| **P0** | **PII leaks into the URL query string** on both dead forms: buyer name/phone/email ride in `?...&name=&phone=&email=` (Request-a-Vehicle) and `?reference=RES-4A2035&phone=<real phone>` (Track). Query strings are logged to server access logs, browser history, proxies and `Referer`. | `src/features/request/components/request-form.tsx`, `src/features/tracking/components/track-form.tsx` | captured page URLs after submit | frontend (must become POST/server-action) |
| **P0** | **Track Your Purchase lookup is a static SAMPLE demo.** It rejects a reservation created 10 minutes earlier: entering `RES-4A2035` + the real phone returns the hard-coded error "We couldn't find that reference...". Source carries `TODO(KHANS TRADING Ltd / backend): wire to the purchase-lookup + OTP verification actions in features/tracking/actions.ts`; `src/features/tracking/` contains only `components/` and `mocks.ts` — **no `actions.ts`**. The error `<p>` and `aria-invalid="true"` are rendered unconditionally in the initial HTML. | `src/features/tracking/components/track-form.tsx` | submit → GET navigation → error state; source comment quoted above | backend (actions) + frontend (wire-up) |
| P1 | **Contact + Booking + Sell forms unverifiable: Turnstile never issues a token.** The widget mounts an empty `<div>` (no iframe, `cf-turnstile-response` length 0) and the Cloudflare script hits `auto_timeout`; server-side guard correctly fails closed with "Please complete the verification challenge." Verified working for the *guard*, **not** verified working for a real browser. If real users hit the same wall, all three conversion paths are dead. | `src/components/shared/turnstile-widget.tsx`, `src/server/security/turnstile-guard.ts` | console: `challenges.cloudflare.com/.../auto_timeout`; `tokenLen: 0`, `iframePresent: false`; alerts: "Please complete the verification challenge." | frontend (widget render/size/timing) — **needs re-test in a real (non-headless) browser** |
| P1 | **Sell/Trade-in blocked by a rate-limit key collision.** First real submit returned "Too many requests. Please try again in a few minutes." Root cause: `contact` (5/h), `booking` (5/h) and `trade-in` (3/h) all call `enforceRateLimit(await getClientKey(), ...)` with the **bare IP**, and `getLimiter()` hard-codes `prefix: 'rate-limit'` for every instance — so all three increment the **same** Redis key `rate-limit:<ip>` for the same 1-hour window. My 3 earlier attempts (1 booking + 2 contact) exhausted the trade-in budget of 3 before any Sell data was sent. `createReservation` explicitly scopes its key (`reservation:<ip>`) "so it does not consume the booking/enquiry buckets" — proving the pattern was known but not applied to the other three. | `src/lib/rate-limit.ts` (`prefix: 'rate-limit'`), `src/features/{contact,booking,trade-in}/actions.ts` | sell submit → `RATE_LIMITED` on attempt #1; scoped key used only in `admin/actions.ts` reservation path | backend |
| P1 | Enquiries → **Reservations tab is hard-coded empty** — `rows={[]}`. Real reservations never appear there (they only show in Deals/Payments/Customers). Source comment: *"Reservations remains empty until a hold query exists."* | `src/app/(admin)/staff/enquiries/page.tsx` line ~114 | tab switches (header changes to `VEHICLE & HOLD`) but body = "No data yet." while `RES-4A2035` exists | backend (hold query) + frontend (wire) |
| P1 | `/cookies` returns **404** — required by DESIGN.md Screen 12B (`/terms`, `/cookies`) | route tree | `GET /cookies` → 404; footer has no cookie-policy link | frontend |
| P1 | **404 page is bare and mis-titled.** Body = 36 characters (`404 - Not Found`) with **no header, no footer, no "Back to home" / "Browse vehicles" buttons, no search field** (DESIGN.md Screen 11), and `<title>` = **"Staff Access \| KHANS TRADING Ltd"** because the root catch-all `src/app/(staff)/[...staffPath]/page.tsx` claims every unmatched path and stamps its metadata before calling `notFound()`. | `src/app/not-found.tsx`, `src/app/(staff)/[...staffPath]/page.tsx` | `document.body.innerText` = 36 chars; `await page.title()` = "Staff Access \| KHANS TRADING Ltd" | frontend |

**Passing (verified):** Reserve wizard submitted end-to-end → **`RES-4A2035`**, consent checkbox gates the submit button, confirmation state renders, 0 console errors, deposit `KSh 500,000` / `QA-TEST-REF-001` later visible in `/staff/payments`. Vehicles: make filter 26→8, sort (all 5 options; `price-asc` verified 1.4M→15.5M), pagination (9/page, `Showing 10–18 of 26`), grid/list toggle, empty state ("No vehicles match your filters" + Clear filters + Request this vehicle). Vehicle detail: finance disclosure opens with correct copy, 4 similar vehicles. Cookie banner appears on first visit and dismisses on "Accept all". Save → header count → Saved page → Compare ("Comparing 2 of 3" + spec rows).

---

### Phase 2 — Responsive (360 / 768 / 1280)

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P2 | Hero carousel dots are **10 px** tall — below the 44 px touch minimum | home hero pagination | `element.getBoundingClientRect().height = 10` at 360 px | frontend |
| P3 | Photo counter renders **`1/0`** (1 of 0 photos) on the Land Cruiser Prado card and detail gallery | vehicle card / detail gallery | `document.body.innerText.match(/1\/0/g)` → 1 hit on `/vehicles`, 2 hits on detail | frontend |
| P2 | List view rows are **958 px tall** — taller than the 537 px grid cards, so "list" is *more* scrolling, not less | `/vehicles?view=list` | `article.offsetHeight`: list 958 vs grid 537 | frontend |

**Passing (verified):** no horizontal page scroll at 360/768/1280 (`scrollWidth === clientWidth` at all three); header 65 px with logo **40 × 119 px** uncropped at 360; mobile drawer = full-width `rgb(11,11,12)` with correct links; filter bottom sheet full-height with sticky **44 px** "Show 26 vehicles"; detail sticky action bar 71 px at 768; `Filters` button 44 px.

---

### Phase 3 — Staff portal

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P3 | Staff gate PIN in `.env.local` is the weak sample value with the comment `#Change this to a real PIN` still attached | `.env.local` (gitignored — confirmed via `git check-ignore`) | PIN length 6 (= `MIN_PIN_LENGTH`), comment present; **value not reproduced in this report** | owner |
| P2 | `createReservation` records **no audit-log entry** (consent is enforced, but there is no before/after trail for a financial hold) | `src/features/admin/actions.ts` `createReservation` | static read of the action body | backend |

**Passing (verified):** PIN gate accepts the configured PIN and rejects a malformed body (`{"ok":true,"data":{"verified":true}}`; wrong input → "Incorrect PIN." with constant-time compare and per-IP + global rate limits); login lands on `/staff/dashboard`; **auth-bypass retest in a fresh isolated browser context: 6/6 routes (`/staff`, `dashboard`, `deals`, `payments`, `costing`, `customers`) redirect to `/staff/login`**; my public submission is reflected in staff — `RES-4A2035` + `QA Test Buyer` in `/staff/deals` and `/staff/customers`, payment `VK294K · 5 December 2026 · bank_transfer · QA-TEST-REF-001 · KSh 500,000` in `/staff/payments`.

---

### Phase 4 — Staff sweep (11 screens)

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P2 | Staff screens are slow to first paint: **FCP 2.5–4.1 s** (dashboard 4.08 s, inventory 2.54 s, deals 2.71 s) | `/staff/*` | `performance.getEntriesByType('paint')` | frontend |
| P2 | `/staff/inventory` HTML payload **290 KB** (dashboard 111 KB, deals 119 KB) — mock/serialised rows inlined into RSC output | `/staff/inventory` | `document.documentElement.outerHTML.length = 290422` | backend (projection) + frontend |

**Passing (verified):** all 11 routes (`dashboard, deals, enquiries, viewings, customers, inventory, add-vehicle, shipments, costing, payments, settings`) returned **HTTP 200** with the correct `<h1>` and **zero console errors**; costing page shows its `RESTRICTED: OWNER · MANAGER · ACCOUNTS` role banner; empty tables render "No data yet." / "No costing records found." rather than crashing.

---

### Phase 5 — Performance

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P2 | Home HTML is **383 KB uncompressed** (39 KB gzip) — large RSC payload for a marketing page | `/` | `curl -w %{size_download}` = 383679; with `Accept-Encoding: gzip` = 39031 | frontend |
| P3 | JS bundle: shared first-load 87.4 kB + per-page; largest chunks 172 kB / 124 kB / 112 kB (polyfills) / 68 kB CSS | `_next/static` | per-chunk `curl` sizes | frontend |

**Passing (verified):** home **FCP 172 ms**, DCL 112 ms, load 149 ms; hero image requested at 66 ms and complete by 84 ms — before CSS/JS, i.e. correct LCP ordering; map tiles load lazily only after scroll; 35 static requests on a fresh home load, 0 dynamic.

---

### Phase 6 — UI/UX vs DESIGN.md

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P1 | **WCAG AA failure:** eyebrow labels in `champagne-dark` (`#9F7F47`) on white = **3.75:1** at 12 px (needs 4.5:1). Observed on "Direct Enquiry" and "Common Questions". | contact page eyebrows | computed-style contrast audit | frontend (token/usage change needs owner approval per AGENTS.md Section 19) |
| P1 | **City copy conflict:** the site is Mombasa (titles, home) but body copy says Nairobi — `/vehicles` 1x Nairobi, `/about` 2x, `/contact` 2x Nairobi vs 1x Mombasa; `/book-viewing` says "Nairobi showroom". | multiple public pages | body-text counts per page | frontend (copy) + owner (which city is correct) |
| P1 | WhatsApp links are the literal placeholder **`https://wa.me/[WHATSAPP]`** — every WhatsApp CTA (header, footer, floating button, card actions) is a dead link | `src/config/site.ts` → all `wa.me` hrefs | `a[href*="wa.me"]` → `["https://wa.me/[WHATSAPP]"]` x3 | owner supplies number, frontend wires |
| P1 | Hero is a **5-slide autoplay carousel**; DESIGN.md Screen 1 specifies "one static hero, no autoplay carousel" and Section 3.4 forbids autoplaying carousels | home hero | active slide advanced 2→3 in 6 s; 8 slide dots | frontend (owner decision: keep carousel vs revert to static) |
| P2 | **Fabricated social proof:** "3 people are viewing this Range Rover right now · 2 minutes ago" on the Vehicles page — invented urgency, no data source | `/vehicles` empty-state region | captured page text | frontend (remove or wire to real data) |
| P2 | Broken vehicle image (HTTP 404) on the **2020 BMW X5** card — shows on Vehicles, Compare and Saved | Unsplash `photo-1556189250-72ba954e6799` | `_next/image` → 404; `naturalWidth === 0`; console error repeated on 3 pages | frontend (swap image URL) |

**Contrast pass (measured):** h1 `18.36:1` · body slate `6.65:1` · mist on ink `5.92:1` · champagne on ink `7.13:1`. Reduced-motion honoured: hero autoplay **pauses** under `prefers-reduced-motion: reduce` (slide index unchanged after 6 s).

---

### Phase 7 — Security (light)

| Sev | Finding | Location | Evidence | Fix owner |
|---|---|---|---|---|
| P1 | Rate-limit key collision (contact/booking/trade-in share one Redis key) — detailed in Phase 2 | `src/lib/rate-limit.ts` (`prefix: 'rate-limit'`) | see Phase 2 P1 | backend |
| P2 | **Turnstile not present on Reserve or Request-a-Vehicle.** Reserve is protected only by a 5/h IP rate limit; Request-a-Vehicle has no handler at all (so no guard either). Guard source claims it covers "contact, sell/trade-in, booking" only. | `src/features/reservation/components/reserve-form.tsx`, `src/features/request/components/request-form.tsx` | `grep -c turnstile-widget` → 0 in both | backend (verify) + frontend (render) |
| P3 | Rate-limit message says "try again in a few minutes" but the window is **1 hour** | `src/features/{contact,booking,trade-in}/actions.ts` | `enforceRateLimit(..., '1 h')` vs message copy | backend |

**Passing (verified):** no service-role key, Turnstile secret or Resend key in the client bundle; `src/lib/supabase/admin.ts` imports `server-only`; API surface is only `/api/staff-gate` (Zod-validated, constant-time compare, per-IP + global rate limits, `405` with `Allow` on GET) while `/api/uploads` and `/api/webhooks` contain only `.gitkeep`; middleware guards `/staff` with a role allow-list **and** the PIN gate cookie — confirmed live by the 6/6 redirect retest; `TURNSTILE_SECRET_KEY` is present (37 chars) so `turnstile-guard` fails **closed** (its source comment claiming `.env.local` does not carry the key is stale); `enforceRateLimit` fail-open is an explicit documented decision in `src/lib/rate-limit.ts`, not an accident; `.env.local` is gitignored; no `dangerouslySetInnerHTML` in public components.

---

## Fix backlog

### P0 — launch blockers
1. **Wire Request-a-Vehicle to a real server action** (POST, Zod-validated, consent-gated, Turnstile-protected) with a success state and a real reference — currently zero data is captured. — *frontend + backend*
2. **Wire Track Your Purchase lookup + OTP** per the existing TODO (`features/tracking/actions.ts`), and move both dead forms off GET so PII stops entering URLs. — *backend + frontend*

### P1 — high
3. Fix the **rate-limit key collision**: scope `contact:`/`booking:`/`sell:` prefixes exactly as `createReservation` already does. — *backend*
4. Re-test **Contact / Booking / Sell Turnstile in a real browser**; if the widget times out for real users, fix render/timing — three conversion paths depend on it. — *frontend*
5. Implement the **Enquiries → Reservations tab** (hold query) instead of `rows={[]}`. — *backend + frontend*
6. Build the **`/cookies` page** (Screen 12B) and link it from the footer. — *frontend*
7. Fix the **404 page**: full Screen 11 layout + correct metadata (stop the staff catch-all from claiming unmatched paths). — *frontend*
8. Fix **champagne-dark eyebrow contrast** (3.75:1 → 4.5:1 or better) — propose a token/usage change via AGENTS.md Section 19. — *frontend + owner*
9. Resolve the **Nairobi vs Mombasa** copy conflict (owner states the correct city). — *owner + frontend*
10. Replace the **placeholder WhatsApp number** (owner supplies it). — *owner + frontend*
11. Replace the **broken BMW X5 image**. — *frontend*
12. Decide on the **hero carousel vs static** per Screen 1. — *owner + frontend*

### P2 — medium
13. Add an **OG image**; set `NEXT_PUBLIC_SITE_URL` to the production domain. — *frontend / owner*
14. Raise **carousel dot touch targets to 44 px**; fix the **`1/0` photo counter**; redesign **list view** (958 px rows). — *frontend*
15. Remove the **fabricated "3 people are viewing"** social proof. — *frontend*
16. Staff performance: FCP 2.5–4.1 s and the 290 KB inventory payload. — *frontend + backend*
17. Add an **audit-log entry to `createReservation`**. — *backend*
18. Add **Turnstile to Reserve** (and to Request-a-Vehicle once it exists). — *backend + frontend*
19. Replace the weak sample **staff-gate PIN** before deployment. — *owner*

### P3 — low
20. `docs/ARCHITECTURE.md` is missing. — *shared*
21. Correct the "few minutes" **rate-limit copy** for a 1-hour window. — *backend*
22. Trim home HTML (383 KB raw) and review large JS chunks. — *frontend*
23. Refresh the stale `.env.local`-has-no-Turnstile-key comment in `turnstile-guard.ts` (backend-owned file). — *backend*
24. Review the staff catch-all route so 404 metadata cannot leak "Staff Access". — *frontend*

---

## Notes and limitations

- **Turnstile could not be solved headless.** Cloudflare's widget reached `auto_timeout` without producing an iframe or token, so Contact, Booking and Sell submissions were **blocked by the (correctly fail-closed) guard** rather than completed. Reserve (no Turnstile) was submitted for real. Re-verify the three gated forms in a normal browser before treating them as working or broken.
- The Sell/Trade-in submit therefore **never persisted data**; `VAL-2024-884` seen on that page is static copy, not a reference.
- All reference codes quoted here (`RES-4A2035`, payment `VK294K`) were created by this audit in the live local database and are real rows, not mock data.
- Secrets were handled without disclosure: the staff PIN and seed password were read from `.env.local` at runtime inside the browser session and are not reproduced anywhere in this report.
- Pre-existing uncommitted files (`docs/qa/security-audit.md` modified, `supabase/.temp/` untracked) predate this audit and were left untouched.
- Cross-referenced prior reports: `docs/qa/frontend-audit.md`, `docs/qa/backend-audit.md`, `docs/qa/security-audit.md`, `docs/qa/outstanding-findings.md`. The Next.js RCE advisories already logged there (`next@14.2.35`) remain **open and out of scope** for this audit.
