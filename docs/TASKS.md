# TASKS.md — shared task board

Handoffs between agents follow AGENTS.md Section 11 formats. Newest entries first.

---

NEEDS-BACKEND: Fix `_auth.ts` login redirect to the hidden staff path (Phase 3d leftover)
Screen / component: `src/app/(admin)/admin/_auth.ts`, `requireRole()` — line 35 `redirect('/admin/login')`
Data needed: none
Actions needed: replace `redirect('/admin/login')` with `redirect(staffLoginPath())`, importing `staffLoginPath` from `@/server/security/staff-gate` (NOT raw `process.env.STAFF_LOGIN_PATH` — AGENTS.md Section 7). The frontend agent could not apply this: its edit permissions are file-level and reject non-router filenames under `src/app/**` (the NEEDS-FRONTEND item assigned this edit to frontend, but the enforced sandbox envelope does not allow it).
Permissions: all staff roles — the redirect fires for unauthenticated `/admin/*` visitors
BLOCKED 2026-12-01 (backend session, re-attempted and re-confirmed): the enforced envelope in `opencode.json` denies this path to BOTH agents. The backend `permissions` list allows `supabase/*`, `src/server/*`, `src/features/*/{actions,queries,schemas,types}.ts`, `src/app/api/*`, `src/lib/supabase/*`, `src/lib/env.ts`, `src/types/database.ts` and the docs, while `edit *` is `deny` — no rule matches `src/app/(admin)/admin/_auth.ts` (the only `src/app` allow is `src/app/api/*`). The edit was attempted this session and returned `permission.rejected`. **Unblock (owner-only config change, AGENTS.md Section 10.5):** add `{ "action": "edit", "resource": "src/app/(admin)/admin/_auth.ts", "effect": "allow" }` to the `backend` agent's `permissions` array in `opencode.json`; the change above is then a two-line edit plus `pnpm lint` + `pnpm typecheck`.
Until ready: practical impact is LOW and is NOT the "redirects to a 404" failure this entry originally described — `src/lib/supabase/middleware.ts` already redirects every unauthorised `/admin/*` request to `staffLoginPath()` before the page renders (verified at lines 168–179), so `_auth.ts:35` is defence-in-depth that only fires if the session expires between middleware and render. Staff reach the login page normally.

BACKEND-READY: Phase 3d auth hardening — hidden login route, server PIN gate, rate limits
Functions: `POST /api/staff-gate` `{ pin }` → verifies `STAFF_GATE_PIN` with a constant-time comparison (SHA-256 digest + timingSafeEqual), sets `staff_gate_verified=true` cookie (HttpOnly, Secure in prod, SameSite=Lax, Path=<STAFF_LOGIN_PATH>, Max-Age 600s); responses 200 / 400 VALIDATION / 401 INVALID_PIN (generic) / 429 RATE_LIMITED + Retry-After (5 attempts / 10 min / IP, sliding window) / 503 NOT_CONFIGURED (fail closed when the PIN env is unset). `checkRateLimit(key, {limit, windowMs})` + `getClientIp(request)` in `src/server/security/rate-limit.ts`; `constantTimeEqual` in `src/server/security/constant-time.ts`; unit tests in `src/server/security/security.test.ts`
Schemas changed: `src/lib/env.ts` + `STAFF_LOGIN_PATH` (single segment, default `/staff-access`), + `STAFF_GATE_PIN` (optional 4–64 chars; empty = unset)
Migrations: none
Docs updated: docs/API.md (new — staff gate, login action, middleware rules, env vars, rate-limit implementation)
Breaking changes: YES — `/admin/login` now returns **404** from the middleware (never redirects), and unauthenticated `/admin/*` now redirects to `STAFF_LOGIN_PATH`. The old login page files still sit in `src/app/(admin)/admin/login/` but are unreachable (middleware short-circuits them); until the NEEDS-FRONTEND item below lands, the staff path 404s and admin login is intentionally unreachable. **Do not deploy Phase 3d before the frontend handoff lands.**
Owner escalations (backend-auditor HIGHs + security-assessor CRITICALs, 2026-12-01, all in-scope fixes applied and live-verified): (1) **Shared rate-limit store**: the in-memory limiter is per process/isolate — on Vercel the real ceiling is `limit × live instances` per 10 min with resets on cold start. Needs a decision (Upstash/Redis/Vercel WAF) before launch. (2) **Rotate the PIN**: `.env.local` holds a 6-digit numeric placeholder PIN as `STAFF_GATE_PIN`; the backend audit report (`docs/qa/backend-audit.md`, Phase 3d section) records its literal value. Replace it with a long, non-guessable passphrase before launch (min 6 enforced server-side; the placeholder passes that bar, so rotation is on the owner). (3) **Self-hosted deployments**: `request.ip` is not populated by Next 14.2.35, and forwarding headers are only spoof-proof where the proxy overwrites them — the residual spoofing window is bounded by the global backstops (60/10min gate, 30/10min login), but a trusted proxy is still required for the full per-IP guarantee.

NEEDS-FRONTEND: Staff login page + PIN gate UI at STAFF_LOGIN_PATH (Phase 3d)
Screen / component: NEW `src/app/(staff)/[...staffPath]/page.tsx` + `pin-form.tsx`; MOVE `src/app/(admin)/admin/login/{login-form.tsx,state.ts,actions.ts}` → `src/app/(staff)/staff-login/` unchanged (imports stay relative), then DELETE the old `(admin)/admin/login/` folder; EDIT `src/app/(admin)/admin/_auth.ts` `redirect('/admin/login')` → `redirect(process.env.STAFF_LOGIN_PATH ?? '/staff-access')`; EDIT `src/components/layout/admin-shell.tsx` logout `href="/admin/login"` → the staff path (better: a real signOut action — pre-existing finding)
Data needed: the page is an async Server Component that reads the client IP stamped by the middleware (`headers().get('x-staff-client-ip') ?? 'unknown'`) and awaits `verifyGateToken(cookies().get('staff_gate_verified')?.value, ip)` (both exported from `@/server/security/staff-gate`); renders `<PinForm />` until verified, `<LoginForm />` after. The cookie value is an HMAC-signed, IP-bound token — DO NOT compare it to a constant. Any path other than `staffLoginPath()` → `notFound()` (this is what makes the old `/admin/login` a 404 for GET too). NOTE: `.env.local` sets `STAFF_LOGIN_PATH=/staff/login` (not the default) — the page reads the env, so it follows automatically
Actions needed: `PinForm` (client) POSTs `{ pin }` to `/api/staff-gate`; on 2xx `router.refresh()` (the cookie is set on that response; the re-render swaps to the login form); on 401/429/503 show `body.error.message` and clear the input. PIN never appears in the bundle — the client only forwards user input
Permissions: none (the page is the gate itself)
Until ready: middleware returns 404 for `/admin/login`, redirects `/admin/*` to the staff path, and enforces gate-cookie (403) + rate limit (429) on login POSTs; `/staff/login` 404s (no page yet) — **Phase 3d must not be deployed before this lands**. Drop-in code below. `.env.example` also needs the two new names (owner-edited file): `STAFF_LOGIN_PATH="/staff-access"` and `STAFF_GATE_PIN=your-6-to-64-character-pin`

**DONE 2026-12-01 (frontend, commit `55e7069` + QA-fix working tree):** staff access page live at `src/app/(staff)/[...staffPath]/page.tsx` — the catch-all serves `STAFF_LOGIN_PATH` (`/staff/login` per `.env.local`) and `notFound()`s every other path; `PinForm` renders until the HMAC gate cookie verifies, then `LoginForm`. Old `src/app/(admin)/admin/login/` deleted. The handoff's colocated `pin-form.tsx` / `(staff)/staff-login/` layout was not creatable — the frontend edit allowlist accepts only router filenames under `src/app/**` — so the four leaves live in `src/components/shared/` (`pin-form.tsx`, `login-form.tsx`, `login-state.ts`, `login-actions.ts`); recorded as a Section 19 proposal in `docs/DECISIONS.md`. `admin-shell` Log out is now a real `signOutAction` form (QA S3d-1) and the gate page redirects already-authenticated staff to `/admin/dashboard` (S3d-3). QA chain: frontend-auditor PASS (0 CRITICAL/HIGH), security assessor 0 CRITICAL / 3 HIGH with S3d-1+S3d-3 fixed in scope; S3d-2 stays the NEEDS-BACKEND above; the assessor's verification round crashed (insufficient balance) and never ran, so those two fixes are code-verified only (lint/typecheck/build green, not live-retested). Still owner/backend-pending: `.env.example` STAFF names, `_auth.ts` redirect, `staff-gate.ts` `server-only` guard, `STAFF_LOGIN_PATH` validator consolidation.

```tsx
// src/app/(staff)/[...staffPath]/page.tsx
import type { Metadata } from 'next';
import Image from 'next/image';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/config/site';
import {
  GATE_COOKIE,
  staffLoginPath,
  verifyGateToken,
} from '@/server/security/staff-gate';
import { LoginForm } from '../staff-login/login-form';
import { PinForm } from './pin-form';

export const metadata: Metadata = {
  title: 'Staff Access',
  description: 'Internal staff portal for KHANS TRADING Ltd dealership operations.',
  robots: { index: false, follow: false },
};

export default async function StaffAccessPage({
  params,
}: {
  params: { staffPath: string[] };
}) {
  if (`/${params.staffPath.join('/')}` !== staffLoginPath()) {
    notFound();
  }

  // The middleware stamps the client IP it used (never trust a
  // client-supplied value for this header).
  const ip = headers().get('x-staff-client-ip') ?? 'unknown';
  const gateVerified = await verifyGateToken(cookies().get(GATE_COOKIE)?.value, ip);

  return (
    <main className="flex min-h-screen flex-col bg-ivory">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <Image
          src="/brand/logo-black.png"
          alt="KHANS TRADING Ltd."
          width={1600}
          height={537}
          className="h-10 w-auto object-contain sm:h-12"
          priority
        />
        <div className="mt-8 w-full max-w-md rounded-md border border-stone bg-white p-6 shadow-md lg:p-8">
          <span className="font-body text-eyebrow uppercase text-champagne-dark">Internal Portal</span>
          <h1 className="pt-2 font-heading text-h2 lg:text-h2-lg">
            {gateVerified ? 'Sign in to your dashboard' : 'Staff access'}
          </h1>
          <p className="pt-2 font-body text-body text-slate">
            {gateVerified
              ? 'Access inventory, sales pipeline, and dealership operations.'
              : 'Enter the staff access PIN to continue.'}
          </p>
          {gateVerified ? <LoginForm /> : <PinForm />}
        </div>
      </div>
      <footer className="px-4 pb-8 sm:px-6">
        <p className="pt-4 text-center font-body text-small text-slate">
          KHANS TRADING <span aria-hidden="true">•</span> Dealership Management
          System <span aria-hidden="true">•</span> Support: {siteConfig.supportEmail}
        </p>
        <p className="pt-2 text-center font-body text-caption text-mist">
          © 2025 KHANS TRADING Ltd. All rights reserved. Authorized staff only.
        </p>
      </footer>
    </main>
  );
}
```

```tsx
// src/app/(staff)/[...staffPath]/pin-form.tsx
'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';

const inputClasses =
  'h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

const labelClasses = 'font-body text-small font-medium text-ink';

export function PinForm() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/staff-gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: { message?: string } };
      if (response.ok) {
        router.refresh();
      } else {
        setError(body.error?.message ?? 'Could not verify the PIN. Please try again.');
        setPin('');
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 pt-6">
      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-sm bg-danger/10 p-3">
          <AlertCircle aria-hidden="true" className="size-5 shrink-0 text-danger" strokeWidth={1.5} />
          <p className="font-body text-small text-danger">{error}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <label htmlFor="staff-gate-pin" className={labelClasses}>
          Staff access PIN
        </label>
        <div className="relative">
          <input
            id="staff-gate-pin"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            required
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            className={`${inputClasses} pr-12`}
          />
          <LockKeyhole
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-mist"
            strokeWidth={1.5}
          />
        </div>
      </div>
      <Button type="submit" variant="primary" className="w-full" disabled={pending}>
        {pending ? (
          <Loader2 aria-hidden="true" className="mr-2 size-5 animate-spin" strokeWidth={1.5} />
        ) : (
          <ArrowRight aria-hidden="true" className="ml-2 size-5" strokeWidth={1.5} />
        )}
        {pending ? 'Checking…' : 'Continue'}
      </Button>
    </form>
  );
}
```


NEEDS-BACKEND: Payments setup settings (bank accounts, methods, policy, partners)
Screen / component: `src/app/(admin)/admin/settings/payments/page.tsx` + `src/features/admin/components/payment-settings-form.tsx` (DESIGN.md Section 8 Admin Screen F)
Data needed: the payments setup configuration — bank accounts shown to clients (incl. default flag), enabled payment methods (M-Pesa off by default), reservation hold period, commitment deposit, refund processing window, supervisor-extension rule, and financing partners (LTV, turnaround, integration status). SAMPLE values live in `src/features/admin/mocks.ts` (`paymentSettingsBanks`, `paymentSettingsMethods`, `paymentSettingsPartners`, `paymentSettingsRefundWindows`)
Actions needed: `getPaymentSettings()`, `savePaymentSettings(input)` (Zod-validated), `upsertBankAccount`, `removeBankAccount`, `setDefaultBankAccount`, `togglePaymentMethod`, `upsertFinancingPartner`, `removeFinancingPartner` — audit-logged (fiscal settlement policy per DESIGN.md) and role-gated
Permissions: owner and manager (write); accounts read-only; enforced server-side per AGENTS.md Section 8
Until ready: presentational form; switches hold local UI state and the save button shows its loading state awaiting the real action (TODO comments in `payment-settings-form.tsx`)

NEEDS-BACKEND: Valuation request submission (sell or trade in) + photo upload
Screen / component: `src/app/(public)/sell-or-trade/page.tsx` + `src/features/trade-in/components/trade-in-form.tsx` (DESIGN.md Section 6 Screen 9)
Data needed: form option lists (makes, years, logbook statuses) from lookups/settings, and the valuation-request record (intent + optional trade target, vehicle info, transmission/fuel, condition rating, logbook status, expected price, contact details, preferred response channel, uploaded photos)
Actions needed: `submitValuationRequest(input)` (Zod-validated, rate-limited and Turnstile-protected per AGENTS.md Section 8) returning the confirmation reference, and `uploadValuationPhoto(file)` (type/size/file-signature validated, private bucket) — typed `{ ok: true, data } | { ok: false, error }` results per AGENTS.md Section 7
Permissions: public form; submissions visible to owner, manager and sales
Until ready: presentational form with correct semantic markup; option lists and the sample upload queue live in `src/features/trade-in/mocks.ts`; TODO comments mark the submission and upload wiring boundaries in `trade-in-form.tsx`

NEEDS-BACKEND: Comparison selection + vehicle spec query
Screen / component: `src/app/(public)/compare/page.tsx` + `src/features/compare/components/compare-controls.tsx` (DESIGN.md Section 6 Screen 8)
Data needed: the visitor's comparison selection (max 3 vehicles, order preserved), the per-vehicle comparison payload (card fields plus the 16 spec values in the 3 groups per `CompareSpecGroup` in `src/features/compare/mocks.ts`), and recommended suggestions
Actions needed: `getComparison(vehicleIds)`, `addToComparison(vehicleId)` (cap of 3 enforced server-side), `removeFromComparison(vehicleId)`, `clearComparison()`, `getCompareSuggestions(vehicleIds)` — Zod-validated per AGENTS.md Section 7
Permissions: public (per-visitor selection until accounts exist); reads follow the published-vehicles visibility rules
Until ready: presentational over the labelled SAMPLE mock; client leaves in `compare-controls.tsx` (`CompareControls`, `CompareRemoveButton`, `CompareAddSlot`) hold local UI state / browser APIs only with TODO comments at the wiring boundaries

NEEDS-BACKEND: Saved vehicles list query + saved/compare mutations
Screen / component: `src/app/(public)/saved-vehicles/page.tsx` + `src/features/saved-vehicles/components/*` (DESIGN.md Section 6 Screen 7)
Data needed: the saved-vehicle list for the current visitor (card fields per `SavedVehicle` in `src/features/saved-vehicles/mocks.ts`, plus saved-at date for the "Recently Saved" sort), saved count for the header badge, and the sort option set (export defines only "Recently Saved")
Actions needed: `getSavedVehicles(filters, sort)`, `saveVehicle(vehicleId)`, `removeSavedVehicle(vehicleId)`, `clearSavedVehicles()`, and a compare selection capped at 3 (`getCompareSelection()`) — validated with Zod, role-aware per AGENTS.md Section 8
Permissions: public (per-visitor list until accounts exist); the compare cap of 3 is enforced server-side
Until ready: presentational over the labelled SAMPLE mock in `src/features/saved-vehicles/mocks.ts`; client leaves (`remove-saved-button`, `clear-saved-button`, `share-shortlist-button`, `saved-select-all`, `saved-sort-menu`, `compare-toggle`, `compare-clear-button`, `saved-empty-cta`) keep local UI state with TODO comments at the wiring boundaries

NEEDS-BACKEND: Shipments pipeline query + stage mutations + document actions
Screen / component: `src/app/(admin)/admin/shipments/page.tsx` + `src/features/admin/components/shipment-*` (DESIGN.md Section 8 Admin Screen M)
Data needed: pipeline summary (vessels/units in transit, port/CFS units, avg transit duration, landed duty pending), shipment board and list rows (reference, vehicle, lot/vessel/carrier, origin, ETA, stage per DESIGN.md Section 7.2, delay flags, voyage progress) with search/origin/carrier/delayed filters and Board/List view, and per-shipment detail (stage timeline with dates and notes, documents with statuses, incurred & projected cost lines, total landed estimate). SAMPLE shapes live in `src/features/admin/mocks.ts` (`shipmentStats`, `shipmentFilterOptions`, `shipmentBoard`, `shipmentListRows`, `shipmentMilestones`, `shipmentDocuments`, `shipmentCosts`, `shipmentDetail`)
Actions needed: `getShipmentPipeline(filters)`, `getShipment(id)`, `updateShipmentStage(stage, note)`, `markArrivedAndAddToStock(id)` (opens Add Vehicle prefilled), `uploadShipmentDocument`, `downloadShipmentDocument` (signed URL), `exportManifest` — audit-logged, role-gated (AGENTS.md Section 8)
Permissions: owner, manager, sales (stock); cost lines shown in the drawer stay subject to the costing restriction in DESIGN.md Section 7.4
Until ready: presentational over the labelled SAMPLE mock; one client entry leaf (`shipment-explorer`, wrapping `shipment-toolbar`, `shipment-board`, `shipment-list-table`) with TODO comments at the mutation boundaries

NEEDS-BACKEND: Costing ledger + cost sheet + cost item mutations
Screen / component: `src/app/(admin)/admin/costing/page.tsx` + `src/features/admin/components/costing-*` (DESIGN.md Section 8 Admin Screen L)
Data needed: costing summary (total landed cost, projected portfolio profit, weighted avg margin, realized margin), ledger rows (vehicle, stock ref, sourcing origin, days in stock, landed cost, asking price, margin + yield band, status) with search/status/origin/yield-band filters, sort and pagination, and per-vehicle cost sheet (unit yield summary, FX lock, itemized cost lines per DESIGN.md Section 7.3 categories, audit lock state). SAMPLE shapes live in `src/features/admin/mocks.ts` (`costingStats`, `costingRows`, `costingSheet`, `costingLineItems`, `costingCategories`)
Actions needed: `getCostingLedger(filters)`, `getCostSheet(vehicleId)`, `addCostLineItem(CostItem: category, note, amount KES, optional original amount + currency + exchange rate, incurred_on)`, `updateCostLineItem`, `deleteCostLineItem`, `lockCostSheet`, `exportCostAnalysis(CSV/PDF)` — audit-logged, role-gated (AGENTS.md Section 8)
Permissions: owner, manager, accounts only; costing and profit invisible to sales and the public, enforced by RLS (DESIGN.md Section 7.4)
Until ready: presentational over the labelled SAMPLE mock; three small client leaves (`costing-filters`, `costing-line-item-form`, `costing-audit-lock`) with TODO comments at the mutation boundaries


NEEDS-BACKEND: Customer detail record + activity + preferences + data requests
Screen / component: `src/app/(admin)/admin/customers/[id]/page.tsx` + `src/features/admin/components/customer-*` (DESIGN.md Section 8 Admin Screen J detail)
Data needed: customer profile (identity, contact, KRA verification state, stats, tab counts), in-flight deal card, chronological activity timeline with categories, preferences (notification channels, vehicle interests), assigned executive, DPA consent date. SAMPLE shapes live in `src/features/admin/mocks.ts` (`customerDetailProfile`, `customerDetailDeal`, `customerDetailTimeline`, `customerDetailPreferences`, `customerDetailDpa`)
Actions needed: `getCustomerDetail(id)`, `postCustomerActivity(...)`, `updateCustomerPreferences(...)`, `reassignExecutive(...)`, and the Kenya DPA 2019 data-subject actions (`exportCustomerData`, `logDataSubjectRequest`, `requestCustomerDeletion`) — audit-logged, role-gated, no personal data in logs (AGENTS.md Section 8); the tab panels for Deals/Payments/Enquiries/Documents/Notes currently render empty states and need their data sections
Permissions: owner, manager, sales (accounts read-only)
Until ready: presentational detail over the labelled SAMPLE mock; two small client leaves (`customer-tabs`, `customer-actions`) with TODO comments; Call/WhatsApp/mailto actions use `siteConfig` placeholders

NEEDS-BACKEND: Customers directory query + CRUD + data requests
Screen / component: `src/app/(admin)/admin/customers/page.tsx` + `src/features/admin/components/{customers-toolbar,customers-table}` (DESIGN.md Section 8 Admin Screen J list)
Data needed: paginated customer rows (identity, contact, attribution source, latest activity, open deals, lifetime value, tags) + summary stats; SAMPLE shapes live in `src/features/admin/mocks.ts` (`customersStats`, `customerRows`, `customersFilterOptions`). Customer detail screen (tabs, activity timeline, preferences, data requests) comes with the detail route
Actions needed: `createCustomer(input)`, `updateCustomer(id, input)`, `exportCustomersCsv(filters)`, and per Kenya Data Protection Act 2019 the export/delete data-request actions (audit-logged, role-gated per AGENTS.md Section 8)
Permissions: owner, manager, sales (accounts read-only); costing fields excluded for sales (DESIGN.md Section 7.4)
Until ready: presentational directory over the labelled SAMPLE mock; search/filters/pagination are native controls with a TODO comment; row Call/WhatsApp actions use `siteConfig` placeholders

NEEDS-BACKEND: Viewings calendar query + booking actions
Screen / component: `src/app/(admin)/admin/viewings/page.tsx` + `src/features/admin/components/{viewings-toolbar,viewings-calendar,viewings-drawer}` (DESIGN.md Section 8 Admin Screen I)
Data needed: bookings for a date range (id, day/hour placement, time label, type, status, vehicle, client, assigned concierge), availability settings (opening hours, slot length, blocked dates), booking detail (reminder state, client particulars, notes, allocated inventory, route, audit trail). SAMPLE shapes live in `src/features/admin/mocks.ts` (`viewingsStats`, `viewingsDays`, `viewingsHours`, `viewingsEvents`, `viewingsLegend`, `viewingsDetail`, `viewingsToolbarOptions`)
Actions needed: `confirmViewing(id)`, `rescheduleViewing(id, slot)`, `markNoShow(id)`, `cancelViewing(id)`, `markViewingCompleted(id)` (audit + client notification per AGENTS.md Section 8), `createViewing(input)`, availability CRUD behind `requireRole`
Permissions: owner, manager, sales
Until ready: presentational week grid + designed open drawer over the labelled SAMPLE mock; controls (range nav, view switcher, filters) are native elements with a TODO comment; the drawer renders the export's designed open state for the Today booking

NEEDS-BACKEND: Vehicle request submission action
Screen / component: `src/app/(public)/request-vehicle/page.tsx` + `src/features/request/components/*` (DESIGN.md Screen 6D)
Data needed: none read; submission payload = the four form sections (make, model/trim, year min/max, body, powertrain, transmission, colour, budget min/max, asset-finance flag, must-haves, import acceptance, timeline window, name, phone, email, preferred channel, consent). SAMPLE confirmation/showcase shapes live in `src/features/request/mocks.ts`
Actions needed: `submitVehicleRequest(input)` in `features/requests/actions.ts` (Zod schema in `schemas.ts`; status lifecycle new|sourcing|found|closed per DESIGN.md Section 7), tracking-code issuance, rate limiting + Turnstile (AGENTS.md Section 8); "Match from stock" admin action later
Permissions: public (customer record created server-side)
Until ready: presentational client leaf `request-form.tsx` with a `TODO(KHANS TRADING Ltd / backend)` comment; the confirmation card renders the export's designed state; the timeline/import/contact chips are UI state only

NEEDS-BACKEND: Viewing booking action + availability query
Screen / component: `src/app/(public)/vehicles/[id]/book/page.tsx` + `src/features/booking/components/{booking-form,booking-confirmation,booking-summary}` (DESIGN.md Screen 6C)
Data needed: viewing availability (next-14-days day chips with Available/Booked, free time slots per day) and the vehicle summary; SAMPLE shapes live in `src/features/booking/mocks.ts` (`bookingDaySlots`, `bookingMorningSlots`, `bookingAfternoonSlots`, `bookingVehicleSummary`, `bookingConfirmation`)
Actions needed: `submitViewingBooking(input)` in `features/viewings/actions.ts` (type viewing|test_drive, date, slot, name, phone, email, notes, consent; Zod schema in `schemas.ts`), availability query behind it, rate limiting + Turnstile (AGENTS.md Section 8), confirmation voucher + reminder scheduling (24h before)
Permissions: public (customer record created server-side)
Until ready: presentational client leaf `booking-form.tsx` with a `TODO(KHANS TRADING Ltd / backend)` comment; the confirmation card renders the export's designed state; the day/slot pickers and consent-gated submit work as UI state only

NEEDS-BACKEND: Deals pipeline board query + stage mutations
Screen / component: `src/app/(admin)/admin/deals/page.tsx` + `src/features/admin/components/{deals-summary,deals-toolbar,deal-card,deals-board}` (DESIGN.md Section 8 Admin Screen G)
Data needed: board columns (stage, count, portfolio value) with deal cards — the SAMPLE shapes live in `src/features/admin/mocks.ts` (`dealsStatCards`, `dealsBoard`, `dealsStageOptions`, `dealsConciergeOptions`); summary strip metrics
Actions needed: `moveDealStage(id, stage, note, notifyClient)` (transaction + audit + notification per AGENTS.md Section 8), `createDeal(input)`, row actions menu (put on hold, cancel); stage list editable in Admin Settings
Permissions: owner, manager, sales (accounts read-only)
Until ready: presentational board over the labelled SAMPLE mock; filters and view toggles are native controls with a TODO comment; drag-and-drop deferred (stage moves will use the confirm dialog flow from DESIGN.md Screen G)

NEEDS-BACKEND: Verified tracker session data + client actions (uploads, notifications)
Screen / component: `src/app/(public)/track/[id]/page.tsx` + `src/features/tracking/components/*` (DESIGN.md Screen 6B)
Data needed: verified-session read model — deal summary, stage timeline with timestamps, current-step explanation fields, document checklist with statuses/reject reasons, issued documents (signed URLs), updates feed, payments ledger + financing, notification prefs. The SAMPLE shapes live in `src/features/tracking/mocks.ts` (`trackSummary`, `trackStages`, `trackCurrentStep`, `trackDocuments`, `trackIssuedDocuments`, `trackUpdates`, `trackPayments`, `trackNotificationChannels`)
Actions needed: `getTrackerDetail(reference)` (session-gated), `uploadClientDocument(...)`, `uploadProofOfPayment(...)`, `saveNotificationPrefs(...)`; hashed OTP session, expiry, no user enumeration (AGENTS.md Section 8); personal data handling per the Kenya Data Protection Act
Permissions: the verified tracker session only (role checks inside the actions)
Until ready: presentational page over the labelled SAMPLE mock; `alert-settings.tsx` is the client leaf with a `TODO(KHANS TRADING Ltd / backend)` comment; uploads/downloads are designed-state buttons

NEEDS-BACKEND: Purchase lookup + OTP verification
Screen / component: `src/app/(public)/track/page.tsx` + `src/features/tracking/components/track-form.tsx` (DESIGN.md Screen 6A)
Data needed: none read before verification (privacy rule: documents/payment details only after two-factor verification)
Actions needed: `lookupPurchase(reference, phone)` returning a masked-vehicle hint + dispatching the OTP (`sendPurchaseOtp`), and `verifyPurchaseOtp(reference, phone, code)` issuing the tracker session — hashed codes, short expiry, limited attempts, no user-enumeration errors (AGENTS.md Section 8); rate limiting + Turnstile
Permissions: public lookup; full deal data only for the verified session (Screen 6B)
Until ready: the two-step lookup is a presentational client leaf with a `TODO(KHANS TRADING Ltd / backend)` comment; the error state, masked phone, ref and countdown are the export's designed SAMPLE state

NEEDS-BACKEND: Vehicle reservation submit action
Screen / component: `src/app/(public)/vehicles/[id]/reserve/page.tsx` + `src/features/reservation/components/{reserve-form,reserve-summary}` (DESIGN.md Screen 6)
Data needed: reservation read model for the summary card (vehicle title/specs/price, holding deposit, balance due, ref) and the buyer summary of step 1; `src/features/reservation/mocks.ts` exports the SAMPLE shapes to replace
Actions needed: `submitReservation(input)` in `features/reservation/actions.ts` (Zod schema in `schemas.ts`): deposit method (bank_transfer | showroom | finance), proof-of-payment upload with server-side validation, lending institution + equity for finance, consent flag; rate limiting + Turnstile per AGENTS.md Section 8; also the step-1 details/edit flow and the step-3 confirmation state
Permissions: public (authenticated-or-anonymous enquiry path; role checks inside the action)
Until ready: presentational client leaf `reserve-form.tsx` with a `TODO(KHANS TRADING Ltd / backend)` comment at the submit boundary; bank coordinates render from `src/config/site.ts` placeholders; buyer/vehicle data are the labelled SAMPLE mock

NEEDS-BACKEND: Vehicle create/update action + photo upload
Screen / component: `src/app/(admin)/admin/add-vehicle/page.tsx` + `src/features/admin/components/add-vehicle-form.tsx` (DESIGN.md Section 8 Admin Screen D)
Data needed: none read; vehicle create/update payload = the form fields (make, model, trim, year, body type, price / price-on-request / negotiable, mileage, transmission, fuel, engine cc, drivetrain, colour, seats, doors, listing status, featured, new-arrival, photos[], overview text, features[])
Actions needed: `createVehicle(input)` / `updateVehicle(id, input)` in `features/vehicles/actions.ts` (Zod schema in `schemas.ts`), photo upload endpoint with server-side type/size/signature validation (AGENTS.md Section 8), draft save, publish; real field validation (the Asking Price error and the "248 characters" counter are the designed preview states)
Permissions: owner, manager, sales (role matrix, DESIGN.md Section 7.4)
Until ready: form is a presentational client leaf with a `TODO(KHANS TRADING Ltd / backend)` comment at the submit boundary; the demo gallery/upload progress is the export's designed SAMPLE state

NEEDS-BACKEND: Inventory list query + mutations (bulk actions, feature toggle, delete, CSV export)
Screen / component: `src/app/(admin)/admin/inventory/page.tsx` + `src/features/admin/components/inventory-*` (DESIGN.md Section 8 Admin Screen C)
Data needed: paginated inventory rows (the `InventoryRow` shape in `src/features/admin/mocks.ts`) with search/status/make/sort/page_size filters and the summary counts
Actions needed: `markVehiclesSold(ids)`, `setVehiclesFeatured(ids, featured)`, `deleteVehicle(id)` (soft-delete rules per AGENTS.md Section 8), `exportInventoryCsv(filters)`; row actions menu (Edit, Mark as sold, Duplicate, Delete) behind `requireRole`
Permissions: owner, manager, sales (delete restricted per role matrix, DESIGN.md Section 7.4)
Until ready: labelled SAMPLE rows/counts in `src/features/admin/mocks.ts`; table form and bulk bar are presentational with TODO comments (the deletion dialog is a working UI leaf in `inventory-delete-dialog.tsx`)

NEEDS-BACKEND: Admin dashboard data queries
Screen / component: `src/app/(admin)/admin/dashboard/page.tsx` + `src/features/admin/components/*` + `src/components/layout/admin-shell.tsx` (DESIGN.md Section 8 Admin Screen B)
Data needed: stat totals (vehicles, in stock, reserved, sold-this-month + gross volume), recent enquiries rows (customer, vehicle, timeline, note, status, suggested action), recently added vehicles, today's viewings agenda, arriving-soon shipments — exact shapes exported from `src/features/admin/mocks.ts`
Actions needed: read queries in the relevant feature `queries.ts` files (deals/enquiries/viewings/shipments/vehicles) composed by one dashboard query; sidebar/top-bar auth display (user name, role) behind `requireRole`
Permissions: owner, manager, accounts, sales (Costing row stays role-gated per DESIGN.md Section 7.4)
Until ready: typed SAMPLE mock in `src/features/admin/mocks.ts` (marked MOCK; presentational data only)

NEEDS-BACKEND: Admin login auth action + password reset
Screen / component: `src/app/(admin)/admin/login/page.tsx` + `src/components/shared/password-input.tsx` (DESIGN.md Section 8 Admin Screen A)
Data needed: none read; auth result shape `{ ok: true, data } | { ok: false, error: { code, message } }`
Actions needed: `signInStaff(input)` server action behind `requireAuth`/role guards in `src/server/auth`; real invalid-credentials error state (currently rendered as the designed preview state); a password-reset flow to replace the "Forgot password?" mailto link (it points at `siteConfig.supportEmail`, the design's `[systems@khanstrading.co.ke]` placeholder)
Permissions: owner, manager, accounts, sales (DESIGN.md Section 7.4)
Until ready: form is presentational markup with a `TODO(KHANS TRADING Ltd / backend)` comment at the submit boundary; show/hide password handled by the shared `PasswordInput` client leaf

NEEDS-BACKEND: Contact form submission action
Screen / component: `src/app/(public)/contact/page.tsx` + `src/features/contact/components/contact-form.tsx` (Screen 5)
Data needed: none (write-only enquiry). Fields: `name`, `phone`, `email`, `interest` (buying|selling|trade-in|finance|other), `vehicle`, `message`, `consent`
Actions needed: `submitContactEnquiry(input) -> { ok: true, data } | { ok: false, error }` in `features/contact/actions.ts` + Zod schema in `features/contact/schemas.ts`; phone validation copy assumes Kenyan format `+254 7XX XXX XXX`; also wire real validation states (the Phone error and the success-confirmation block are currently rendered as the designed preview states)
Permissions: public (rate limited, Turnstile per AGENTS.md Section 8)
Until ready: form is presentational markup with a `TODO(KHANS TRADING Ltd / backend)` comment at the submit boundary in `contact-form.tsx`; the consent line (DESIGN.md Section 4) is enforced client-side by `src/components/shared/consent-gate.tsx`

NEEDS-BACKEND: Vehicles list query and search-param contract
Screen / component: `src/app/(public)/vehicles/page.tsx` + `src/features/vehicles/components/*` (Screen 2, built on the typed mock in `src/features/vehicles/mocks.ts`)
Data needed: paginated vehicle list — `searchVehicleList(filters) -> { items, total, page, pageCount, rangeStart, rangeEnd }` (exact mock signature to replace in `queries.ts`); item fields = `VehicleCardData` (`slug, make, model, trim, year, price, status, image, imageAlt, mileageKm, transmission, fuelType, engineCc, photoCount, drive?`) plus `bodyType, modelFamily, fuelCategory, colourFamily, transmissionCategory, listedAt`. Page size 9.
Actions needed: confirm or correct the search-param names now consumed (Zod-validated in the mock via `vehicleListSearchSchema`): `make`, `model`, `body_type[]`, `status[]`, `transmission[]`, `fuel[]`, `colour[]`, `min_price`, `max_price`, `year_from`, `year_to`, `sort` (`newest|price-asc|price-desc|year-desc|mileage-asc`), `view` (`grid|list`), `page`. Real schema belongs in `features/vehicles/schemas.ts`.
Permissions: public read (published vehicles only)
Until ready: `searchVehicleList` / `parseVehicleListSearch` / `vehicleListSearchSchema` in `src/features/vehicles/mocks.ts` (marked MOCK). NOTE (contract change, not breaking): `VehicleCardData` gained an optional `drive?: string` (the Vehicles export draws drive as the 4th spec chip; engine size stays where `drive` is absent — Home unaffected).

NEEDS-BACKEND: Currency formatter casing ("Ksh" vs "KSh")
Screen / component: `src/lib/format.ts` (`formatCurrency`), used by VehicleCard prices on Home
Data needed: none
Actions needed: `formatCurrency(6850000)` must render exactly `KSh 6,850,000` (DESIGN.md Section 1) on every runtime. Current output on local Node ICU is `Ksh 6,850,000` (lowercase s): the `.replace('KES', 'KSh')` is a no-op when ICU already localises to `Ksh`/`KSh`, so casing is ICU-version dependent (local vs Vercel may differ).
Permissions: n/a (formatter)
Until ready: Home renders prices through `formatCurrency` as-is (may show `Ksh` locally). Fix suggestion: normalise with `.replace('Ksh', 'KSh').replace('KES', 'KSh')` or use `currencyDisplay: "code"` and replace the code.

NEEDS-BACKEND: Vehicle list URL search parameter contract
Screen / component: Home hero search form (`src/features/home/components/hero-section.tsx`), body-type tiles, "Browse by make" links, footer category links
Data needed: canonical URL search-param names and value formats for vehicle list filters (currently assumed: `make`, `model`, `max_price`, `body_type`, kebab/lowercase values)
Actions needed: confirm or correct the param names in `features/vehicles/schemas.ts`; frontend will align the form and links
Permissions: public read (published vehicles only)
Until ready: links point at `/vehicles?...` with the assumed names; no page exists yet to consume them

NEEDS-BACKEND: Featured and new-arrival vehicle queries
Screen / component: Home "Featured vehicles" (8) and "New arrivals" (4) grids (`src/app/(public)/page.tsx`)
Data needed: server-side query returning published vehicles flagged `is_featured` / `is_new_arrival`, fields matching `VehicleCardData` (slug, make, model, trim, year, price, status, image, imageAlt, mileageKm, transmission, fuelType, engineCc, photoCount)
Actions needed: `getFeaturedVehicles(limit)`, `getNewArrivals(limit)` in `features/vehicles/queries.ts`
Permissions: public read
Until ready: using typed mock in `src/features/vehicles/mocks.ts` (clearly labelled SAMPLE data, DESIGN.md Section 0.7)

BACKEND-READY: Admin authentication (login, middleware gate, seed script)
Functions: signInAction(formData) in src/app/(admin)/admin/login/actions.ts -> LoginState {ok:true} | {ok:false,error:{code,message}}; requireStaff() / requireFinanceStaff() in src/app/(admin)/admin/_auth.ts (server-side guards wired on all 16 admin pages; finance restriction on costing/payments/settings); middleware admin gate in src/lib/supabase/middleware.ts (app_metadata.role in staff allow-list, /admin/* -> /admin/login)
Schemas changed: LoginState + initialLoginState in src/app/(admin)/admin/login/state.ts
Migrations: none (auth lives in Supabase Auth)
Docs updated: backend-audit.md, security-audit.md (2026-12-01 Phase 2 sections)
Breaking changes: none. Notes: seed via `node --env-file=.env.local src/scripts/seed-admin.ts` (requires SEED_ADMIN_PASSWORD); role vocabulary still pending owner ruling (DECISIONS.md 2026-12-01)
