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
