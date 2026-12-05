# docs/API.md — KHANS TRADING Ltd API reference

Backend surface: server actions for app mutations, route handlers only for
webhooks, uploads, callbacks — and, as of Phase 3d, the staff access gate.
All mutations return the typed `{ ok: true, data } | { ok: false, error }`
shape (AGENTS.md Section 7); internal errors are never leaked.

---

## Staff access gate (Phase 3d auth hardening)

The staff login moved from `/admin/login` (which now returns **404**) to a
hidden, environment-driven path (`STAFF_LOGIN_PATH`, default
`/staff-access`; the live `.env.local` uses `/staff/login`). Before the
credentials form is shown, staff must pass a PIN gate.

### `POST /api/staff-gate`

Verifies the pre-login PIN and sets the gate cookie.

- **Body (JSON, Zod-validated):** `{ "pin": string }` (1–64 chars)
- **Rate limits:** per-IP 5 attempts / 10 minutes (sliding window) **and** a
  global backstop of 60 attempts / 10 minutes across all clients. On exceed:
  `429` + `Retry-After` header, body
  `{ ok: false, error: { code: "RATE_LIMITED", message } }`.
- **Comparison:** constant-time (`timingSafeEqual` over SHA-256 digests —
  `src/server/security/constant-time.ts`) against `STAFF_GATE_PIN`.
- **Responses (all `Cache-Control: no-store`):**
  - `200` `{ ok: true, data: { verified: true } }` + sets
    `staff_gate_verified=<token>` where the token is **HMAC-SHA256-signed
    and bound to the client IP** (`<expiry>.<signature>` over
    `staff-gate|<expiry>|<ip>`, keyed by `STAFF_GATE_PIN` — see
    `src/server/security/staff-gate.ts`). Cookie: `HttpOnly`, `Secure` in
    production, `SameSite=Lax`, `Path=<STAFF_LOGIN_PATH>`, `Max-Age=600`
    (10 minutes).
  - `400` `{ ok: false, error: { code: "VALIDATION", message: "Enter the access PIN." } }`
  - `401` `{ ok: false, error: { code: "INVALID_PIN", message: "Incorrect PIN." } }`
    (identical message for every failure; never echoes the configured value)
  - `405` on `GET`, with `Allow: POST`
  - `429` rate limited (above)
  - `503` `{ code: "NOT_CONFIGURED" }` when `STAFF_GATE_PIN` is unset or
    below 6 characters — the gate fails closed (issuer AND verifier enforce
    the same minimum).
- **PIN secrecy:** `STAFF_GATE_PIN` is server-only. It is never in a
  `NEXT_PUBLIC_` variable, never in the client bundle, and never in the HTML
  source. The gate cookie cannot be forged: readers verify the HMAC
  server-side and require the same client IP.

### Gate cookie trust model

The cookie value is not a constant and not transferable between clients.
Verification happens in two places, both server-side:

- **The login page** (server component) renders the credentials form only
  after `verifyGateToken(cookieValue, ip)` returns true, where `ip` is read
  from the `x-staff-client-ip` request header **stamped by the middleware**
  (client-supplied values are overwritten).
- **The middleware** enforces the same check on `POST <STAFF_LOGIN_PATH>`:
  an invalid, expired, foreign-IP or missing token → `403 GATE_REQUIRED`
  before the login action runs. The credentialed phase is then rate limited
  (per-IP 5/10 min plus a global backstop of 30/10 min) → `429` +
  `Retry-After`.

### Login server action `signInAction`

- **Location:** `src/app/(admin)/admin/login/actions.ts` (to be re-homed to
  the staff login folder — see `docs/TASKS.md` NEEDS-FRONTEND).
- **Input (Zod):** `email` (trim, email), `password` (1–200 chars).
- **Protection:** the middleware enforces the gate cookie (403) and the rate
  limits (429) on every `POST` to the staff login path before the action
  executes, covering the server-action POST and a no-JS POST alike. When the
  action is re-homed, it should also check the limiter itself
  (defence in depth for non-path-based action dispatch).
- **States:** `VALIDATION` (bad input), `AUTH_FAILED` (one generic message
  for every failure mode — no account enumeration), success redirects to
  `/admin/dashboard`.

### Middleware routing rules (`src/lib/supabase/middleware.ts`)

1. `GET|POST /admin/login` → **404**. (The trailing-slash form 308-redirects
   to `/admin/login` first, then 404s.) The old URL is decommissioned, never
   redirected.
2. Requests to `<STAFF_LOGIN_PATH>`: the middleware computes the client IP,
   stamps it into `x-staff-client-ip` (overwriting client values), verifies
   the gate cookie on POST (403) and applies the per-IP + global rate limits
   (429). Path comparison is normalised (trailing slashes).
3. Any `/admin` or `/admin/*` request without a Supabase session whose
   `app_metadata.role` is in the staff allow-list (`ADMIN`, `owner`,
   `manager`, `accounts`, `sales`) → **redirect to `STAFF_LOGIN_PATH`**.
4. All other requests → session refresh only.

### Environment variables

| Name | Purpose | Default |
|---|---|---|
| `STAFF_LOGIN_PATH` | Hidden path that replaces `/admin/login`; must be a lowercase path not under `/admin` | `/staff-access` |
| `STAFF_GATE_PIN` | Pre-login PIN (server-only, 6–64 chars); also the HMAC key for the gate token | unset → gate returns 503 (fail closed) |

Validation lives in `src/lib/env.ts`; the runtime readers use
`staffLoginPath()` in `src/server/security/staff-gate.ts` (middleware cannot
import `env.ts`). Both enforce the same rules.

### Rate-limit implementation

`src/server/security/rate-limit.ts` — in-memory sliding-window limiter
(`checkRateLimit(key, { limit, windowMs })` → `{ allowed, remaining,
retryAfterSeconds }`, `resetRateLimit(key)` for ops overrides) plus
`getClientIp(request)`. Store is bounded (`MAX_BUCKETS = 10 000` with lazy
eviction) and shared per process via `globalThis`. Unit tests:
`src/server/security/security.test.ts`.

**Client-IP trust model and residual risk:** `getClientIp` prefers
`request.ip` (populated only on hosts that support it), then strictly
validated `x-real-ip` / first valid `x-forwarded-for` entry (real IPv4
octets or IPv6-shaped values; arbitrary hex strings are rejected), then
`'unknown'` (shared dev bucket). On hosts whose proxies overwrite the
forwarding headers (Vercel does), per-IP keys cannot be spoofed; on hosts
that pass client-supplied headers through, per-IP keys can be diluted by
spoofing — **that residual is bounded by the global caps above**, which an
attacker cannot key around. Self-hosted deployments should place a trusted
proxy in front that overwrites the forwarding headers.

**Known limitation (escalated):** in-memory state is per process/isolate. On
multi-instance hosts the per-IP and global ceilings multiply by the live
instance count and state resets on cold start. A shared store
(Upstash/Redis) or platform-level rate limiting (Vercel WAF) is required
before launch at scale — see `docs/TASKS.md`.

---

## Lead capture (Phase 4a)

Server Actions only — no new routes (AGENTS.md Section 8). Every action accepts
either a plain object or `FormData` (`toActionInput` in
`src/server/action-contract.ts`), validates the whole payload with Zod before
touching the database, and returns the shared typed result:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string; fieldErrors?: Record<string, string[]> } };

type ActionErrorCode =
  | 'VALIDATION' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'RATE_LIMITED'
  | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL';
```

`message` is always safe to render. Database and internal error text is never
returned, and failures are not logged because the error object can carry the
submitted personal data (AGENTS.md Section 8).

All three input schemas are `.strict()`: a payload carrying a key the schema
does not model is rejected with `VALIDATION` and a message naming it, rather than
succeeding while the field is silently dropped. This matters today because the
existing forms submit fields that have no columns yet (the sell form's
`expected_price`, `photos`, `condition`, …). `toActionInput` strips Next.js's
`$ACTION_*` FormData bookkeeping fields, so a progressively-enhanced
`<form action={serverAction}>` still validates.

### Public write actions

| Action | File | Table | Rate limit |
|---|---|---|---|
| `submitEnquiry(input)` | `src/features/contact/actions.ts` | `enquiries` | 5 / 10 min / IP + 200 / 10 min global |
| `submitSellSubmission(input)` | `src/features/trade-in/actions.ts` | `sell_submissions` | 5 / 10 min / IP + 200 / 10 min global |
| `submitBooking(input)` | `src/features/booking/actions.ts` | `bookings` (status `PENDING`) | 5 / 10 min / IP + 200 / 10 min global |
| `createReservation(input)` | `src/features/admin/actions.ts` | `customers`, `deals`, `payments` | 5 / 10 min / IP + 200 / 10 min global + 5 / h shared |

Schemas: `src/features/{contact,trade-in,booking}/schemas.ts`. Those three
require `consent === true` at the boundary (DESIGN.md Section 4, Kenya DPA
2019) and normalise Kenyan phone numbers to `+254…` / `0…` before storage.

`createReservation(input)` (`createReservationSchema` in
`src/features/admin/schemas.ts`) is the public reserve flow (DESIGN.md Screen
6). It takes the public `vehicleSlug` (looked up with
`prisma.vehicle.findUnique({ where: { slug } })`) and requires
`consent === true`; a vehicle that is missing or not `AVAILABLE` is rejected.
It reuses a live customer matched case-insensitively by email (or creates one
with source `WEBSITE`), then creates one `deals` row (`LOCAL_STOCK`,
`VEHICLE_RESERVED`, reference `RES-XXXXXX`) and, when `depositAmount > 0`, one
`payments` row. The whole write is a single transaction; money is passed to
`numeric(14,2)` as canonical 2dp strings, and a deposit above the vehicle price
is rejected. **Still required before the form ships:** Turnstile. `viewingDate`
is validated but not persisted: `deals` has no viewing-date column and no
`bookings` row is created. `customers.email` is not unique, so the
find-or-create is not race-proof until a partial unique index is added.

Record ids (`vehicleId` and the admin status-update ids) are validated by
`recordId()` in `src/server/validation.ts` — a bounded safe-character-set check,
**not** a cuid. `Vehicle.id` is `@default(cuid())`, but that default only applies
to rows the app creates; the catalogue rows currently in the database use ids
such as `veh_001` (verified by query), so a cuid validator rejected every
existing vehicle and made bookings impossible. The foreign-key existence check
does the real work.

The global rate cap is deliberately generous (200 / 10 min). A tight shared
bucket is itself a denial-of-service against the only conversion path: a handful
of IPs could exhaust it and block every genuine visitor. Sustained abuse at this
level should alert an operator rather than reject real customers.

`submitEnquiry` and `submitBooking` verify the referenced vehicle exists before
the write, so a stale link returns `VALIDATION` (or `CONFLICT` when the vehicle
is `SOLD`) instead of a foreign-key exception.

### Admin actions (role-checked at the data layer)

| Action | File | Guard |
|---|---|---|
| `updateEnquiryStatus(id, status)` | `src/features/contact/actions.ts` | `checkStaff()` |
| `updateSellSubmissionStatus(id, status)` | `src/features/trade-in/actions.ts` | `checkStaff()` |
| `updateBookingStatus(id, status)` | `src/features/booking/actions.ts` | `checkStaff()` |
| `createVehicle(input)` | `src/features/admin/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `createShipment(input)` | `src/features/admin/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `createCostingItem(input)` | `src/features/admin/actions.ts` | `checkStaff(FINANCE_ROLES)` |
| `approvePayment(input)` | `src/features/admin/actions.ts` | `checkStaff(FINANCE_ROLES)` |
| `saveSettings(input)` | `src/features/admin/actions.ts` | `checkStaff(SETTINGS_ROLES)` |
| `createCustomer(input)` | `src/features/customers/actions.ts` | `checkStaff(STAFF_ROLES)` |
| `updateCustomer(id, input)` | `src/features/customers/actions.ts` | `checkStaff(STAFF_ROLES)` |

`createVehicle` validates with `createVehicleSchema` (`src/features/admin/schemas.ts`), generates a unique URL slug (`YYYY-make-model`, numeric suffix on collision), writes `price` as a 2dp value into `numeric(14,2)`, and returns `{ ok: true, data: { id, slug } }`. A duplicate VIN returns `CONFLICT`; no Prisma error text is returned.

`createShipment` validates with `createShipmentSchema` (`src/features/admin/schemas.ts`): `vehicleId` is required, `status` defaults to `pending`, and `origin`, `destination`, `vessel`, `eta` and `note` are optional. It returns `{ ok: true, data: { id } }`. A missing vehicle (Prisma `P2003`) returns `VALIDATION` with a `vehicleId` field error; every other failure returns the generic `INTERNAL` message.

`createCostingItem` validates with `createCostingItemSchema` (`src/features/admin/schemas.ts`): a vehicle id, one of the five categories (`purchase`, `shipping`, `duty`, `clearing`, `prep`), a description, a 2dp amount and a `paid` flag. It returns `{ ok: true, data: { id } }`; a missing vehicle (Prisma `P2003`) returns `VALIDATION` with a `vehicleId` field error. The guard is `FINANCE_ROLES`, so `sales` can neither read nor write costing data (DESIGN.md Section 7.4).

`approvePayment` validates with `approvePaymentSchema` (`src/features/admin/schemas.ts`): `{ paymentId }`, where `paymentId` is an opaque record id (`recordId`, the same convention as the other admin actions). It performs one conditional update — `id`, `deletedAt: null` and `status: PENDING_VERIFICATION` — setting `status: CONFIRMED` and `approvedAt`, so two concurrent approvals cannot both transition the row. An already-confirmed row returns `{ ok: true, data: { id } }` (idempotent); a missing or soft-deleted row returns `NOT_FOUND`; `FAILED` / `REFUNDED` rows return `CONFLICT`. Status values follow DESIGN.md Section 7 (`PENDING_VERIFICATION`, `CONFIRMED`, `FAILED`, `REFUNDED`) and live in the `PaymentStatus` enum added by `20261205103156_add_payment_status.sql`. The guard is `FINANCE_ROLES`, so `sales` cannot approve payments. `approvedAt` records when; the audit-log table required by AGENTS.md Section 8 (who, before and after) is still open. `getPayments` now also returns `status` on each `AdminPaymentRow`.

`saveSettings` validates with `saveSettingsSchema` (`src/features/admin/schemas.ts`): business contact fields, `currency` (3-letter code, default `KES`), `timezone` (validated IANA zone, default `Africa/Nairobi`), `dateFormat` (one of `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`) and three notification booleans defaulting to `true`. Contact values may stay as bracketed placeholders until the owner supplies real details (AGENTS.md Section 2); the format checks accept a placeholder token. It upserts the single `settings` row at the seeded fixed id and returns `{ ok: true, data: { id } }`. The guard is `SETTINGS_ROLES` (`ADMIN`, `owner`, `manager`; DESIGN.md Section 7.4) — `accounts` and `sales` cannot change business configuration. Unknown fields are rejected by the strict schema.

`createCustomer` and `updateCustomer` validate with `createCustomerSchema` / `updateCustomerSchema` (`src/features/customers/schemas.ts`): a 2–120 character name, a phone normalised to the Kenyan format (`+254`/`0` then `7` or `1` plus 8 digits, with spaces, dashes and parentheses stripped), an optional lowercased email, an optional KRA PIN (`A########Z`), the `CUSTOMER_SOURCES` enum, `vip`, and bounded `notificationPrefs` / `tags` arrays. Both schemas are strict. `updateCustomer` is the create schema `.partial()` with a refine rejecting an empty payload, so only supplied fields change; optional fields cannot be cleared yet because there is no `null` sentinel in the contract. Both return `{ ok: true, data: { id } }`; an unknown id returns `NOT_FOUND`. The guard is `STAFF_ROLES`, and no personal data or Prisma error text is returned. The update `where` clause matches on `id` only, so a soft-deleted customer can still be edited; excluding `deletedAt` rows needs a follow-up contract change.

### Admin read queries

`listEnquiries(params)`, `getEnquiryStatusCounts()` (`src/features/contact/queries.ts`);
`listSellSubmissions(params)`, `getSellStatusCounts()` (`src/features/trade-in/queries.ts`);
`listBookings(params)`, `getBookingCalendar(from, to)` (`src/features/booking/queries.ts`);
`getSettings()` (`src/features/admin/queries.ts`) returns the single settings
row (or `null`) and requires finance staff, matching the settings screen guard.
Each calls `checkStaff()` itself (AGENTS.md Section 8: middleware is never the
only gate) and returns ISO-8601 strings rather than `Date` objects.

### Central guard

`src/server/auth/guards.ts` exports `Role`, `STAFF_ROLES`, `FINANCE_ROLES`,
`requireAuth()`, `requireRole(roles)` (throws, for pages) and `checkStaff(roles)`
(returns a typed result, for queries and actions). **Roles are read from
`app_metadata`, never `user_metadata`** — `user_metadata` is writable by the
signed-in user, so trusting it would allow self-promotion to `owner`.

### Not implemented yet (tracked in `docs/TASKS.md`)

The Turnstile **widget** on the three public forms (the server-side
verification landed in Phase 5a, below), the upload UI, and the schema gaps
that prevent some form fields from being stored.

---

## Phase 5a — bot protection, storage and uploads

### Cloudflare Turnstile on the public forms

`src/server/security/turnstile.ts` (pure verification) and
`src/server/security/turnstile-guard.ts` (environment-aware gate).

- Every public write action (`submitEnquiry`, `submitSellSubmission`,
  `submitBooking`) calls `verifyCaptcha(token, ip)` after its rate limits and
  **before** any database work.
- **Input contract:** an optional `turnstileToken` key on each input schema
  (`src/features/contact/schemas.ts`, `src/features/trade-in/schemas.ts`,
  `src/features/booking/schemas.ts`). The widget renders its own field named
  `cf-turnstile-response`; map it explicitly to `turnstileToken` — the
  schemas are `.strict()` and reject the raw widget field name.
- **Configuration:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and
  `TURNSTILE_SECRET_KEY`, both optional in `src/lib/env.ts`:
  - **no keys at all** → one `[turnstile][SECURITY]` warning per process and
    verification is **skipped**, so development and CI keep working (owner
    instruction for Phase 5a; the missing key is a tracked release blocker);
  - **site key set, secret missing** → every protected form **fails closed**
    with `INTERNAL`. A rendered widget the server cannot verify must never
    report success;
  - **secret set** → missing or rejected token returns `VALIDATION` with
    `fieldErrors.turnstileToken`; Cloudflare unreachable / non-2xx / timeout
    returns `INTERNAL` (fail closed: the control is never bypassed during an
    outage).
- **Verification call:** `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`,
  5-second timeout, `remoteip` sent only when it is a plausible IP.
- **Secret handling:** server-only, read exclusively inside `src/server/**`,
  never in a `NEXT_PUBLIC_` variable, never logged.

**Deployment order:** do not set `TURNSTILE_SECRET_KEY` in an environment
until the widget is rendered on all three forms (Phase 5b), or every public
form submission will be rejected.

### `uploadPhoto(input)` — `src/features/documents/actions.ts`

Staff-only upload entry point for files this repository owns.

- **Input:** `FormData` with `file` + `purpose`, or `{ file: File; purpose }`.
- **`purpose` is required:** `vehicle_photo` (public `vehicle-photos` bucket)
  or `client_document` (private `client-documents` bucket). It is not
  defaulted, because defaulting to the public bucket would publish whatever
  the caller forgot to label.
- **Validation before a byte is stored** (`src/server/storage/file-validation.ts`):
  non-empty, ≤ 8 MB, signature sniffed from magic bytes (JPEG / PNG / WebP,
  plus PDF for client documents only), and the browser-supplied MIME type must
  neither contradict the signature nor sit outside the allow-list. An SVG or
  HTML file renamed to `.png` is rejected.
- **Object naming:** generated server-side
  (`vehicles|client-documents/YYYY/MM/<uuid>.<ext>`); the uploader's filename
  is never used.
- **Result:** `ActionResult<{ bucket, path, kind, url }>`. `url` is the
  permanent public URL for vehicle photography and a **5-minute signed URL**
  for client documents (`null` if signing failed after a successful upload —
  request a fresh one rather than re-uploading).
- **Guards:** `checkStaff(STAFF_ROLES)` on every call plus a per-user limit of
  30 uploads / minute. The service-role Storage client is confined to
  `src/server/storage/photo-uploads.ts` (AGENTS.md Section 8).
- **Not wired to UI yet** — Phase 5b adds the file input and progress state.

**Known transport limit (open HIGH, `docs/TASKS.md`):** Next 14's default
server-action body limit is **1 MB**. Files between 1 MB and the 8 MB business
limit are rejected by the framework before this action runs, so the visitor
gets the framework error rather than `Choose a file smaller than 8 MB.` The fix
is `experimental.serverActions.bodySizeLimit` in `next.config.mjs` (shared
file — needs a handoff/approval) or an `/api/uploads` route handler, which
AGENTS.md Section 8 already designates for uploads.

### `deletePhoto(input)` — `src/features/documents/actions.ts`

Staff-only removal of a file stored by `uploadPhoto`, so a document
accidentally published to the public bucket is not permanent.

- **Input:** `{ path, purpose }` (or `FormData` with the same field names).
- **`path` is matched against the exact generator shape**
  (`vehicles|client-documents/YYYY/MM/<uuid>.<ext>`) and must sit under the
  prefix for the given `purpose`, so the action cannot delete arbitrary
  objects in the bucket or cross buckets.
- **Result:** `ActionResult<{ path }>`. Idempotent — a missing object succeeds.
- **Gap:** there is still no audit trail; no `audit_log` table exists yet
  (`docs/TASKS.md`, open HIGH).

### Vehicle lookup accepts a slug or a primary key

`submitBooking` and `submitEnquiry` resolve `vehicleId` with
`findFirst({ where: { OR: [{ id }, { slug }] } })` and write the resolved
primary key. `/vehicles/[id]/book` and the vehicle detail page carry the route
**slug** (`toyota-land-cruiser-300-2023`), while the foreign key stores
`veh_001`-style ids; before Phase 5a every booking and every vehicle-linked
enquiry failed with "That vehicle is no longer listed."
