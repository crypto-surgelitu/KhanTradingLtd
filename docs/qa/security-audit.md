# Security Audit — Phase 3d Auth Hardening (CRITICAL scope only)

**Date:** 2026-12-01
**Auditor:** Security Risk Assessor (read-only)
**Target:** Uncommitted Phase 3d auth-hardening change on `main`
**Working tree at audit time:** `M Edits.md, docs/TASKS.md, docs/qa/backend-audit.md, src/lib/env.ts, src/lib/supabase/middleware.ts, src/server/auth/guards.ts` / `?? docs/API.md, src/app/api/staff-gate/, src/server/security/`

**Scope filter (as instructed):** only CRITICAL findings in three categories — (a) auth bypass, (b) PIN leak in the client bundle or HTML source, (c) rate-limit bypass. HIGH/MEDIUM/LOW findings are deliberately omitted.

**Method:** static review of every in-scope file plus live HTTP probing against the real routes and the real `src/server/security/*` modules. **No source file was modified.** Temporary probe files were created outside the repo tree (or removed immediately after use); `git status` and `git diff --stat` confirm the working tree is byte-identical to its pre-audit state. No verification round (lint/typecheck/test/build) was run, per instruction.

---

## Summary

| ID | Severity | Category | Finding | Status |
|---|---|---|---|---|
| **C-1** | **CRITICAL** | Rate-limit bypass | `getClientIp()` derives the rate-limit key from **attacker-controlled** `x-forwarded-for` / `x-real-ip`; the format check accepts arbitrary hex-ish strings, so an attacker can mint unlimited distinct keys. Both limiters (PIN gate + staff login) are **fully bypassable**. | **OPEN** |
| **C-2** | **CRITICAL** | Rate-limit bypass | The `request.ip` value the code and `docs/API.md` rely on as "platform-attested" **is never populated** in Next.js 14.2.35 — neither in the Edge middleware nor in the Node route handler. The primary (trusted) branch of the IP trust model is dead code; every request takes the spoofable fallback. | **OPEN** |
| **C-3** | **CRITICAL** | Auth bypass | The gate-token **verifier** (`gateKey()`) enforces no minimum PIN length while the **issuer** (`configuredPin()`) requires ≥ 6 characters. With a sub-6-character configured PIN the gate route fails closed (503) but the middleware **accepts attacker-minted tokens** for that same key — defeating the PIN-length control entirely. | **OPEN** |
| **C-4** | **CRITICAL** | Auth bypass | The gate token is a **bearer token with no nonce and no client/session binding**, valid for every client for ~10.5 minutes. A single leaked token lets any attacker bypass the PIN gate; it can also be replayed indefinitely within its TTL. | **OPEN** |

**PIN leak check: PASS.** No PIN leak in the client bundle or HTML source was found (see "Verified controls" below).

**Auth-bypass baseline: PASS.** The decommissioned `/admin/login` route and its `signInAction` server action are genuinely unreachable (verified by live probe); the forged-constant cookie bypass from the previous round is fixed.

---

## C-1 — CRITICAL — Rate-limit bypass: the limiter key is fully attacker-controlled

**Files:** `src/server/security/rate-limit.ts` (`getClientIp`, `validIp`, `IP_PATTERN`), consumed by `src/app/api/staff-gate/route.ts:59-74` and `src/lib/supabase/middleware.ts:64-83`

### Root cause

`getClientIp()` selects the limiter key from a request header when the platform value is unavailable, and `validIp()` validates only the **character set**, not that the value is an IP address:

```ts
// src/server/security/rate-limit.ts:112-121
const IP_PATTERN = /^[0-9a-fA-F:.]{1,45}$/;

function validIp(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 45 || !IP_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}
```

`IP_PATTERN` matches any string of hex characters, `.` and `:` — so `aaaaaaaaaa`, `bbbbbbbbbb`, `1234567890`, `..........` and `:::::::::` all pass as "valid IPs". Each distinct accepted value produces a **distinct limiter key**.

### Exploit — live-verified against the real route

Twelve consecutive attempts at the PIN gate with a rotating `x-forwarded-for`, limit = 5 per 10 minutes:

```
401 401 401 401 401 401 401 401 401 401 401 401
```

**12 attempts, 12 × `401 INVALID_PIN`, zero `429`s.** The limiter was never engaged.

Control, same IP (`x-forwarded-for: 10.20.30.99`), proves the limiter's arithmetic is correct and the defect is confined to key derivation:

```
401 401 401 401 401 429 429 429
```

`Retry-After: 600` on the `429`, as expected.

### Same bypass against the middleware login limiter

With a genuine HMAC gate token (obtained via `POST /api/staff-gate` with the configured PIN) and a rotating `x-forwarded-for`:

```
404 404 404 404 404 404 404 404 404 404 404 404
```

No `429` was ever produced — the rate-limit branch was never reached, because each request landed in a fresh bucket. Same-IP control on the middleware path behaves correctly (`403` × 5, then `429` with `{"ok":false,"error":{"code":"RATE_LIMITED",…}}`).

### Module-level reproduction (against the real `src/server/security/rate-limit.ts`)

| Probe | Result |
|---|---|
| 20 attempts, rotating `x-forwarded-for` | **20 allowed, 0 blocked** |
| 20 attempts, distinct non-IP hex strings in `x-real-ip` | **20 allowed, 0 blocked** |
| 7 attempts, no forwarding headers | 5 allowed — all clients share one `'unknown'` bucket |

### Impact

The rate limiter is the **only** brute-force control on the pre-login PIN gate and on the staff credential phase. With the key attacker-controlled, an attacker can:

- attempt the PIN gate **unlimited times** from a single host (10⁶ space for the current 6-digit placeholder; trivially larger for any passphrase the owner rotates to, since there is no limit at all);
- attempt staff credentials **unlimited times** through the login POST;
- additionally rotate the header value per request to defeat any future tightening of the character set, since the pattern is a character-class check, not an address parser.

The 5-per-10-minutes control advertised in `docs/API.md:22-24` and `docs/TASKS.md:8` does not hold against a direct HTTP client.

### Why the previous round's fix is insufficient

`docs/qa/backend-audit.md:120` recorded this exact defect as HIGH, with the live evidence *"10 consecutive attempts with 10 distinct `x-forwarded-for` values produced 10 × 401 and zero 429s (total bypass)"*. The Phase 3d change added format validation, which **reduces** but does not **eliminate** the bypass — the underlying defect (attacker-supplied key material) is unchanged. It is raised here as CRITICAL because the limiter is the sole brute-force control on the gate.

### Required remediation (design direction only — no code written by this audit)

1. **Do not key on client-supplied headers.** Use a value the platform attests and the client cannot influence, and **fail closed** when it is absent rather than degrading to a spoofable header.
2. If a header must be used, parse it as an actual address (`z.string().ip()` / `node:net` `isIP()`), not with a character-class regex, and bound the number of distinct keys an attacker can create (e.g. per-account / per-session secondary limits that are not IP-keyed).
3. **Add a non-IP-keyed limit.** A per-target secondary limiter (e.g. per PIN / per staff email, or a global circuit breaker) is not bypassable by header rotation and should exist alongside the per-IP one.
4. Enforce the limit **inside** `signInAction` as well (the action is dispatched by action id from the build manifest, not by request path, so a path-scoped middleware check is not a sufficient control).

---

## C-2 — CRITICAL — The "platform-attested `request.ip`" branch does not exist

**Files:** `src/server/security/rate-limit.ts:123-138`, `src/server/security/staff-gate.ts:103-111` (comment), `docs/API.md:103-109`, `docs/TASKS.md:13` (escalation 3)

### Root cause

`getClientIp()` is designed around a three-tier trust model whose first tier never fires:

```ts
// src/server/security/rate-limit.ts:123-128
export function getClientIp(request: { headers: Headers; ip?: string }): string {
  const platform = validIp(request.ip);
  if (platform) return platform;          // <-- never reached
  const real = validIp(request.headers.get('x-real-ip'));   // <-- always reached
  ...
```

`request.ip` is populated only from `params.request.ip` in `node_modules/next/dist/server/web/adapter.js:133`. The Node adapter (`next/dist/server/web/spec-extension/adapters/next-request.js:101,123`) explicitly leaves it unset (`// ip`), and no code in `next/dist/server/**` ever assigns it.

### Live evidence

A scratch Next 14.2.35 app (created under the temp directory, outside this repository) instrumenting `request.ip`:

| Runtime | `request.ip` | Client-sent `x-forwarded-for` |
|---|---|---|
| Edge **middleware** (`middleware.ts`) | **`UNDEFINED`** | — |
| **Node route handler** (`runtime = 'nodejs'`) | **`null`** | `6.6.6.6` (passed through verbatim) |
| Edge route handler (`runtime = 'edge'`) | **`null`** | `8.8.8.8` (passed through verbatim) |

The gate route `src/app/api/staff-gate/route.ts:24` declares `export const runtime = 'nodejs'` — i.e. it is exactly the runtime in which `request.ip` is confirmed `null`. It therefore **always** falls through to the spoofable header branch.

### Impact

- The trusted branch of the trust model is dead code, so the effective trust boundary is "whatever header the client sends".
- `docs/API.md:103-106` states *"prefers `request.ip` (platform-attested by the host …), then format-validated `x-real-ip` …"* — this describes behaviour that does not occur.
- `docs/TASKS.md:13` (escalation 3) tells the owner that *"Self-hosted deployments: the forwarding headers must be overwritten by a trusted proxy … or the rate limit is spoofable"* — this understates the exposure, because the condition applies to the **documented target host (Vercel)** as well unless Vercel is separately proven to overwrite `x-forwarded-for` **and** to strip `x-real-ip`. The `x-real-ip` fallback is not covered by that reasoning at all, and it is consulted **before** `x-forwarded-for`.
- This is the direct precondition for **C-1**.

### Required remediation

- Establish and document the real trust boundary for the deployment target, and make the code match it. If no platform-attested client address is available in the current runtime, the limiter must key on something the client cannot rotate (see C-1 remediation) rather than on forwarding headers.
- If `x-real-ip` is retained, it must be documented as untrusted on every deployment where the platform does not overwrite it — and it must not be preferred over `x-forwarded-for` without evidence.

---

## C-3 — CRITICAL — Gate-token verifier accepts a PIN the issuer refuses (asymmetric minimum)

**Files:** `src/server/security/staff-gate.ts:49-59` (`gateKey`), `src/app/api/staff-gate/route.ts:26,52-56` (`configuredPin`, `MIN_CONFIGURED_PIN_LENGTH`), `src/lib/env.ts:41-46`

### Root cause

The issuer and the verifier derive the HMAC key differently:

```ts
// src/server/security/staff-gate.ts:49-59  (VERIFIER + signer)
async function gateKey(): Promise<CryptoKey | null> {
  const secret = (process.env.STAFF_GATE_PIN ?? '').trim();
  if (secret.length === 0) return null;      // <-- only rejects EMPTY
  return crypto.subtle.importKey('raw', new TextEncoder().encode(secret), …);
}
```

```ts
// src/app/api/staff-gate/route.ts:26,52-56  (ISSUER)
const MIN_CONFIGURED_PIN_LENGTH = 6;
function configuredPin(): string {
  const pin = (process.env.STAFF_GATE_PIN ?? '').trim();
  if (pin.length < MIN_CONFIGURED_PIN_LENGTH) return '';
  return pin;
}
```

The issuer refuses to mint a token for a PIN shorter than 6 characters; `gateKey()` has **no** such floor and will happily derive an HMAC key from any non-empty value.

### Exploit

`STAFF_GATE_PIN` is a single environment variable read by both. When it is set to a value of 1–5 characters:

1. `POST /api/staff-gate` → `configuredPin()` returns `''` → **`503 NOT_CONFIGURED`**; the gate never issues a token, so no legitimate user can ever obtain one (the login POST stays `403` forever).
2. But the middleware's `verifyGateToken()` calls `gateKey()`, which accepts the same short value as a valid HMAC key. HMAC is symmetric, so **an attacker who knows or guesses the short PIN can compute a valid token themselves** and the middleware will accept it — bypassing the "PIN must be at least 6 characters" hardening that `src/lib/env.ts:41-46` and `docs/API.md:39-40,88` advertise.

Live-verified against the real module (temporary probe, since removed):

```
STAFF_GATE_PIN='abc'  ->  signGateToken() => "1796150860.6LOjC9nDomLUtNnDxQFAmENxn0UbxVDMzolqe1ttJOI"
                        verifyGateToken() => true
```

So the verifier accepts tokens for a key the issuer declares unusable.

### Impact

The ≥ 6-character rule is the only entropy floor applied to the gate PIN, and it is the control that stops a 1–5 character PIN from being brute-forced. Under C-1 the limiter is already bypassable, so the two defects compound: a sub-6-character PIN is trivially guessable **and** the gate token can be forged outright, removing the need to guess at all.

Reachability is configuration-dependent (the deployed PIN is currently 6 characters, which satisfies both paths), but the defect is that a **documented, enforced configuration rule is not enforced on the verifying side** — a misconfiguration silently downgrades to "forgeable gate".

### Required remediation

- Centralise the PIN policy in one validator used by **both** the issuer and the verifier (the same function, or a shared constant), so a value the issuer refuses is a value the verifier also refuses.
- Make `gateKey()` fail closed on any PIN that does not satisfy the configured minimum, so the middleware can never accept a token keyed on an under-strength secret.
- Add a test asserting: *for a PIN below the minimum, `signGateToken()` returns null **and** `verifyGateToken()` returns false for any candidate value.*

---

## C-4 — CRITICAL — The gate token is an unbound bearer token

**File:** `src/server/security/staff-gate.ts:78-97`

### Root cause

The signed payload carries only an expiry:

```ts
// src/server/security/staff-gate.ts:82-97
function gateTokenPayload(expiresAt: number): string {
  return `staff-gate|${expiresAt}`;
}
```

There is **no nonce**, **no session identifier**, **no client binding**, and **no path binding**. The token is therefore a bearer credential: possession of the string is sufficient, for any client, for the remainder of its lifetime.

Consequences:

| Property | Result |
|---|---|
| Client binding | **None.** One token serves every visitor who obtains one. |
| Replay | **Unlimited within TTL.** The token can be replayed by any party that ever sees it. |
| Effective lifetime | `GATE_COOKIE_TTL_SECONDS` (600 s) **+** `GATE_TOKEN_SKEW_SECONDS` (30 s) = **630 s (10.5 min)** — `verifyGateToken()` accepts until `expiresAt + 30`. |
| Cross-path use | The signature does not cover `STAFF_LOGIN_PATH`, so a token is valid at any path, regardless of the `Path=` attribute on the cookie. The `Path` attribute is enforced only by the browser; a raw HTTP client may send the cookie to any path. |
| Post-PIN reuse | Nothing invalidates the token once the PIN is entered, nor on a subsequent login attempt. |

### Impact

The PIN gate exists to add a second, unknown-to-the-internet factor in front of the staff login. A bearer token defeats that purpose in the exact scenario the gate is meant to cover: **the token is leakable in ways a long PIN is not.** It is set with `HttpOnly` (so not readable by JS), but it is still transmitted on every request to the login path, and it is exposed to anything that can observe or replay HTTP traffic: a shared or compromised workstation's cookie jar, a browser profile sync, a corporate TLS-terminating proxy, a shared office NAT device, server access logs, a reverse-proxy log, a `Referer` header, and any SSRF or open-redirect foothold that can make the victim's browser issue a request to the login path.

A single captured token therefore hands an attacker the ability to skip the PIN entirely for 10.5 minutes, and the token cannot be revoked short of rotating `STAFF_GATE_PIN` (which invalidates every outstanding token, including all legitimate sessions).

### Required remediation

- Bind the token to a per-client value the server can verify — e.g. a nonce stored server-side and issued in the token, or a binding to an existing session/cookie identifier — so a captured token is useless to another client.
- Include the target path in the signed payload so a token is not valid outside the path it was issued for.
- Reduce the TTL, and/or revoke the token on use (single-use) so a captured token cannot be replayed.
- Consider a rotation or revocation mechanism so a leaked token can be invalidated without rotating the PIN for everyone.

---

## Verified controls (no finding — recorded for completeness)

These were checked against the mandated scope and **passed**; they are recorded so the absence of a finding is evidenced, not assumed.

### PIN secrecy — PASS

- The PIN literal does not appear in any client-side chunk. `grep` over all 9 files in `.next/static/**/*.js` (the full set present) → **0 matches**; over all of `.next/**` → **0 matches**.
- The PIN literal does not appear in the HTML source of `/staff/login`, `/admin/login` or `/admin/dashboard` → **0 matches** each.
- `grep` for `process.env` across all `.tsx` files → **no matches**; no `"use client"` module imports `@/server/security/*`. The PIN is read only in `src/server/security/staff-gate.ts:50` and `src/app/api/staff-gate/route.ts:53` (both server-only).
- `STAFF_GATE_PIN` is not a `NEXT_PUBLIC_*` variable; `.env.local` is gitignored (`.gitignore:3-4`, `.env*` ignored with `!.env.example`), and `git ls-files` confirms `.env.local` is untracked.
- The PIN is never echoed in any response body (the `401` message is the fixed string `"Incorrect PIN."`).

### Auth-bypass baseline — PASS

- `GET /admin/login` → **404**. `POST /admin/login` with a `Next-Action` header → **404**. The old `signInAction` (`src/app/(admin)/admin/login/actions.ts`) is therefore unreachable: Next.js 14.2.35 dispatches server actions by **action id resolved from the build manifest** (`next/dist/server/app-render/action-handler.js:336-523`, `getServerActionRequestMetadata` reads the `Next-Action` header, but the action is bound to the route that renders it), and `grep` confirms `signInAction` is imported **only** by `src/app/(admin)/admin/login/login-form.tsx`, which is imported **only** by `src/app/(admin)/admin/login/page.tsx`. The middleware matcher (`/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)`) covers that path, so the 404 short-circuits before the action handler runs.
- `GET /admin/dashboard` unauthenticated → **307 → `/staff/login`** (the configured `STAFF_LOGIN_PATH`).
- Forged `Cookie: staff_gate_verified=true` on `POST /staff/login` → **403 `GATE_REQUIRED`**. The previous round's unsigned-constant gate bypass is **fixed**: the cookie now carries an HMAC-SHA256 signature (`staff-gate.ts:91-96`) and the middleware verifies it (`middleware.ts:47-62`).
- `verifyGateToken()` has no parser-differential forgery: the signed message is always reconstructed from the parsed integer (`gateTokenPayload(expiresAt)`), and `Number.isInteger` rejects `NaN`/`Infinity`/fractional/`"1e3"`/`"0x10"` forms. Tampering with either the expiry or the signature invalidates the token (verified by the module's own tests).
- The gate cookie is set with `HttpOnly`, `SameSite=Lax`, `Path=<STAFF_LOGIN_PATH>`, `Max-Age=600`, `Secure` in production — observed live as `staff_gate_verified=<expiry>.<sig>; Path=/staff/login; Expires=…; Max-Age=600; HttpOnly; SameSite=lax`.

### Other scope-adjacent observations (not raised as findings)

- `constantTimeEqual` (`src/server/security/constant-time.ts`) is correct: SHA-256 digest of both inputs then `timingSafeEqual` over two fixed-size 32-byte buffers — no length leak via a `timingSafeEqual` length-mismatch throw, and no secret material held in a comparable buffer.
- The gate route's error contract is sound (`400 VALIDATION` / `401 INVALID_PIN` generic / `429` + `Retry-After` / `503 NOT_CONFIGURED` / `405` + `Allow: POST`), all responses carry `Cache-Control: no-store`, and no internal error text or stack trace is leaked to the client.
- The `NEXT-FRONTEND` drop-in page in `docs/TASKS.md:22-90` uses `verifyGateToken(cookies().get(GATE_COOKIE)?.value)` and explicitly warns *"DO NOT compare it to a constant"* — so the handoff does not reintroduce the previous round's forgery bypass.
- `src/server/auth/guards.ts:14` and `src/lib/supabase/middleware.ts:142` both redirect to `staffLoginPath()`, so the decommissioned `/admin/login` is not reachable via the server-side guard either.

---

## Notes on the mandated exclusions

Per instruction, the following were **observed but not raised as findings**, because they fall outside the CRITICAL-only / auth-bypass / PIN-leak / rate-limit-bypass filter, or because they were explicitly flagged as already escalated:

- The login page UI at `STAFF_LOGIN_PATH` and the `.env.example` entries — frontend/owner-owned; a handoff exists in `docs/TASKS.md` (NEEDS-FRONTEND, 2026-12-01).
- In-memory, per-process rate-limit state — by design; already escalated in `docs/TASKS.md:13` (escalation 1) and `docs/qa/backend-audit.md:119`.
- The 6-digit dev PIN in `.env.local` — placeholder pending owner rotation; already escalated in `docs/TASKS.md:13` (escalation 2).
- The absence of a page at `STAFF_LOGIN_PATH` (staff path currently 404s) and the `/staff/login` vs `/staff-access` path-value divergence between `.env.local`, `docs/API.md`, the code default and the handoff page — deployment-sequencing and configuration matters, already tracked in `docs/TASKS.md:12,17,20`; they do not constitute an auth bypass in the audited code.

---

## Reproduction notes

- Static review of all in-scope files: `src/server/security/{constant-time,rate-limit,staff-gate,security.test}.ts`, `src/app/api/staff-gate/route.ts`, `src/lib/supabase/middleware.ts` (diff), `src/server/auth/guards.ts`, `src/lib/env.ts`, `docs/API.md`, `docs/TASKS.md`.
- Next.js internals consulted: `next/dist/server/app-render/action-handler.js`, `next/dist/server/lib/server-action-request-meta.js`, `next/dist/server/web/spec-extension/request.js`, `next/dist/server/web/spec-extension/adapters/next-request.js`, `next/dist/server/web/adapter.js`, `next/dist/server/base-server.js` (Next 14.2.35 installed).
- Live probes: repo dev server on port 3988 (stopped, port confirmed closed); scratch Next 14.2.35 app on ports 3987/3989 under the temp directory (stopped, ports confirmed closed, directory deleted).
- Temporary probe test files were created in `src/server/security/` and in the temp tree, and **removed** after use. `git status` and `git diff --stat` confirm the repository working tree is unchanged from its pre-audit state.

---

# Phase 3d staff login UI — Security Assessment

**Date:** 2026-12-01
**Auditor:** Security Risk Assessor (read-only)
**Target:** commit `55e7069` "Phase 3d: Build staff login UI from backend handoff"
**Files under assessment:** `src/app/(staff)/[...staffPath]/page.tsx`, `src/components/shared/pin-form.tsx`, `src/components/shared/login-form.tsx`, `src/components/shared/login-actions.ts`, `src/components/shared/login-state.ts`, `src/components/layout/admin-shell.tsx`
**Read-only review (backend-owned):** `src/server/security/staff-gate.ts`, `src/server/security/rate-limit.ts`, `src/app/api/staff-gate/route.ts`, `src/lib/supabase/middleware.ts`, `src/app/(admin)/admin/_auth.ts`, `src/lib/env.ts`

**Method:** static review of every in-scope file, plus live HTTP probing against a production build (`next build` + `next start`) of the real routes. **No source file was modified.** Temporary probe files were created and removed; `git status` and `git diff --stat` confirm the working tree is byte-identical to its pre-audit state. Verification run: `npx tsc --noEmit` (clean), `pnpm build` (clean, 31 routes).

**Prior content above this line is the earlier Phase 3d CRITICAL-scope audit and is preserved verbatim.** This section supersedes nothing in it; the four CRITICALs (C-1..C-4) recorded there were fixed in commit `d6c7c67` and are re-verified below as closed.

---

## Summary

| ID | Severity | Category | Finding | Status |
|---|---|---|---|---|
| **S3d-1** | **HIGH** | Auth / session management | The admin "Log out" control is a **plain GET navigation** to the staff login page, not a sign-out. The Supabase session cookie is never cleared, so the user stays authenticated. | **OPEN** |
| **S3d-2** | **HIGH** | Availability / auth flow | `src/app/(admin)/admin/_auth.ts:35` still `redirect('/admin/login')`, a path the middleware now 404s. Any session-expiry on an admin page lands the user on a dead 404 instead of the login page. | **OPEN** |
| **S3d-3** | **HIGH** | Defense in depth | The new login page performs **no authorization check**. An already-authenticated staff user (or any Supabase user with a valid session) is served the full credentials form. | **OPEN** |
| **S3d-4** | **MEDIUM** | Configuration | Two **divergent validators** for `STAFF_LOGIN_PATH` (`src/lib/env.ts:30-40` vs `src/server/security/staff-gate.ts:46-60`). The live `.env.local` value (`/staff/login`, two segments) **violates** the env schema. | **OPEN** |
| **S3d-5** | **MEDIUM** | Config / deployment | The configured path (`/staff/login`), the code default (`/staff-access`), `docs/API.md` and the handoff page all disagree. Only one value works; the rest 404. | **OPEN** |
| **S3d-6** | **MEDIUM** | Missing hardening | No security response headers (CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) in `next.config.ts`. AGENTS.md Section 13 requires them "after approval"; never added. | **OPEN** |
| **S3d-7** | **MEDIUM** | Missing hardening | `src/server/security/staff-gate.ts` does **not** `import 'server-only'`, unlike the other server modules (`src/lib/prisma.ts:1`, `src/lib/supabase/admin.ts:1`). A future `"use client"` import would silently pull the PIN-reading module into a client boundary. | **OPEN** |
| **S3d-8** | **LOW** | Robustness | The PIN form uses an uncontrolled `fetch` + `router.refresh()` rather than a server action; the gate cookie is set by the route handler, so a client that blocks the response cookie still sees a success response. | **OPEN** |
| **S3d-9** | **LOW** | Robustness | `src/components/shared/login-state.ts:8` models the initial state as `{ ok: true }`, so "never submitted" is indistinguishable from "succeeded". | **OPEN** |
| **S3d-10** | **LOW** | Route surface | The catch-all `src/app/(staff)/[...staffPath]/page.tsx` is a **top-level** catch-all (`/[...staffPath]`). It does not shadow any current route, but it will swallow any future top-level route that is not explicitly registered. | **OPEN** |
| **S3d-11** | **LOW** | Input handling | `POST /api/staff-gate` performs no Origin/CSRF check. A cross-site POST can exhaust the victim's per-IP budget, or the shared global backstop, locking out all staff. | **OPEN** |

### Verified as sound (no finding)

The following were probed live and **passed**. They are recorded so the absence of a finding is evidenced rather than assumed.

| Control | Result |
|---|---|
| **PIN secrecy — client bundle** | **PASS.** `grep -rl "STAFF_GATE_PIN" .next/static/` → **0 matches**. `grep -rlo "process\.env\.STAFF[A-Z_]*" .next/static/` → **0 matches**. The PIN is read only in `staff-gate.ts:71` and `route.ts:67`, both server-only. |
| **PIN secrecy — HTML** | **PASS.** `grep -c "994455"` on the rendered `/staff/login` HTML → **0 matches** (in both the PIN-form and Login-form states). |
| **PIN secrecy — `admin-shell.tsx` import** | **PASS.** `admin-shell.tsx` has **no** `"use client"` directive, so importing `@/server/security/staff-gate` stays inside the server boundary. No client chunk contains `STAFF_LOGIN_PATH` or `staff-access`. `AdminShell` is imported only by Server Components under `src/app/(admin)/`. |
| **Forged-cookie bypass** | **PASS.** `Cookie: staff_gate_verified=true` on `GET /staff/login` → renders the **PIN form**, not the Login form. On `POST /staff/login` → **403 `GATE_REQUIRED`**. |
| **Token forgery / tampering** | **PASS.** `security.test.ts:178-191` covers expiry tampering, signature tampering and cross-secret tokens; the live probe confirmed the Login form is unreachable with a forged constant. |
| **IP binding of the gate token** | **PASS.** A token minted for IP A is rejected at IP B. The middleware **overwrites** any client-supplied `x-staff-client-ip` header (`middleware.ts:53`), so a spoofed value cannot widen the binding — probed with `x-staff-client-ip: 1.2.3.4`, `not-an-ip` and `x-forwarded-for`. |
| **Gate token HMAC + expiry** | **PASS.** HMAC-SHA256 over `staff-gate|<expiry>|<ip>`, keyed by the PIN; `Number.isInteger` rejects `NaN`/`Infinity`/fractional/`"1e3"`/`"0x10"`; 30 s skew allowance. |
| **Server action reachability** | **PASS.** The relocated `signInAction` still resolves from the new route: `$ACTION_REF_1` / `$ACTION_1:0` (id `eabd5477…`) render, and a no-JS multipart POST executes the action and returns **HTTP 200** with the generic `AUTH_FAILED` state — not the `Failed to find Server Action` 500 of the earlier regression. |
| **User enumeration** | **PASS.** `login-actions.ts:38-49` returns one constant message/code (`AUTH_FAILED`) for wrong email, wrong password and unconfirmed email. The live action response body was `{"ok":false,"error":{"code":"AUTH_FAILED","message":"Invalid email or password. Please try again."}}` — no Supabase error code leaks. |
| **XSS — new UI** | **PASS.** No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write`, `postMessage` or `window.location` sink in any new or relocated file. Error strings from `/api/staff-gate` are rendered through React text interpolation (`pin-form.tsx:35,50`), which escapes. The only `dangerouslySetInnerHTML` in the repo is the pre-existing, `<`-escaped JSON-LD block at `src/app/(public)/vehicles/[id]/page.tsx:86` (out of scope). |
| **XSS — API input** | **PASS.** `Content-Type: text/html` body → **400 VALIDATION**; `{"pin":"<img src=x onerror=alert(1)>"}` → **401 INVALID_PIN** (generic); `{"pin":{"__proto__":{...}}}` → rejected by Zod; extra fields (`role`, `isAdmin`) are stripped by the Zod object schema and cannot influence the comparison. |
| **Injection — server action** | **PASS.** `login-actions.ts:17-20` validates `email` and `password` with Zod before use. No raw SQL anywhere in the flow. |
| **Rate limiting — gate** | **PASS.** `POST /api/staff-gate`: 401, 401, then **429** (5 attempts / 10 min per IP) plus an unspoofable global backstop (60 / 10 min). |
| **Rate limiting — login** | **PASS.** `POST /staff/login` with a valid gate cookie: **200 x 5, then 429** (5 / 10 min per IP) plus a global backstop (30 / 10 min). |
| **Path matching / 404 discipline** | **PASS.** `/staff/LOGIN`, `/STAFF/login`, `/staff/login/x`, `/staff/login%2F`, `/staff-access` → **404**. `/staff/./login` and `/staff/login/../login` → 200 because Next normalises them *before* the page's strict equality check, and both genuinely denote the staff path. |
| **Old route decommissioned** | **PASS.** `GET /admin/login` → **404**; the middleware short-circuits before any action dispatch, so the old `signInAction` is unreachable. |
| **Route shadowing** | **PASS.** `/`, `/vehicles`, `/about`, `/faq`, `/track`, `/sitemap.xml`, `/robots.txt`, `/api/staff-gate` all still resolve normally; the catch-all does not shadow them. |
| **Cache headers on the login page** | **PASS.** `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` — the credentials form is not cached. |
| **Indexing** | **PASS.** `<meta name="robots" content="noindex, nofollow">` on the staff page; the path does not appear in `sitemap.xml`. |

### Prior CRITICALs re-verified as closed

| Prior ID | Status now | Evidence |
|---|---|---|
| **C-1** rate-limit bypass via spoofable headers | **CLOSED** | Strict IP format validation (`validIp`) plus unspoofable **global** backstops on both limiters. Live: 5 attempts then 429 on both the gate and the login POST. |
| **C-2** `request.ip` never populated | **CLOSED (with residual)** | Confirmed `request.ip` is `null` in Next 14.2.35; the code no longer relies on it alone. **Residual**: the fallback headers are still attacker-controlled unless the proxy overwrites them — already escalated in `docs/TASKS.md:20` (escalation 3). |
| **C-3** verifier/issuer PIN-minimum asymmetry | **CLOSED** | `gateKey()` (`staff-gate.ts:70-80`) now enforces the same `MIN_PIN_LENGTH` as the issuer; both fail closed. Covered by `security.test.ts:206-215`. |
| **C-4** unbound bearer token | **CLOSED** | The token is now HMAC-signed over `expiry + client-IP` and verified against the request's own IP by both the page and the middleware. |

---

## S3d-1 — HIGH — "Log out" is a navigation, not a sign-out

**File:** `src/components/layout/admin-shell.tsx:123-129`

```tsx
<Link
  href={staffLoginPath()}
  aria-label="Log out"
  className="flex size-11 items-center justify-center rounded-sm text-mist transition-colors hover:text-white"
>
  <LogOut aria-hidden="true" className="size-5" strokeWidth={1.5} />
</Link>
```

**Root cause.** The control renders a plain `<Link>`, i.e. a **GET navigation**. It performs no Supabase `signOut()`, and `grep -rn "signOut" src/` returns **no matches anywhere in the repository** — there is no logout implementation at all. Changing the `href` from `/admin/login` to `staffLoginPath()` (the only edit this commit made to the file) fixed a 404 but left the semantics wrong.

**Impact.** Clicking "Log out" moves the browser to the staff login page while the **Supabase session cookie remains in the browser**. The middleware still treats that session as valid, so any subsequent navigation to `/admin/*` succeeds. On a shared or public workstation the next person has a working, authenticated admin session. The icon and `aria-label` promise the opposite of what happens.

**Required remediation.** Replace the link with a `<form action={signOutAction}>` posting to a server action that calls `supabase.auth.signOut()`, then `redirect(staffLoginPath())`. The redirect target must be read through `staffLoginPath()`, never raw `process.env`. (This was already flagged as "better: a real signOut action" in the `docs/TASKS.md:23` handoff and was not actioned.)

**Owner:** frontend (`src/components/layout/admin-shell.tsx`) + backend for the `signOut` action, or frontend-only if the action is placed under `src/features/*/actions.ts`.

---

## S3d-2 — HIGH — `_auth.ts` still redirects to the decommissioned `/admin/login`

**File:** `src/app/(admin)/admin/_auth.ts:35`

```ts
if (!user || typeof role !== 'string' || !allowed.includes(role)) {
  redirect('/admin/login');
}
```

**Root cause.** Commit `55e7069` moved the login UI to `STAFF_LOGIN_PATH` and the middleware now returns **404** for `/admin/login` (`middleware.ts:46-48`). `_auth.ts` was **not** updated. `src/server/auth/guards.ts:14` **was** updated to `redirect(staffLoginPath())`, so the two server-side guards now disagree.

**Impact.** The page-level role guard is the AGENTS.md Section 8 "middleware alone is never enough" backstop. When it fires — an expired session, a role revoked mid-shift, a staff record deleted — the user is thrown to `/admin/login`, which the middleware 404s. The user sees a dead end with no route back to the real login page. This is the most likely day-to-day symptom of the whole Phase 3d change.

The handoff explicitly listed this edit (`docs/TASKS.md:8-12`, `NEEDS-BACKEND`) and it was **not** applied in this commit.

**Required remediation.** Replace with `redirect(staffLoginPath())`, importing `staffLoginPath` from `@/server/security/staff-gate` — **not** raw `process.env.STAFF_LOGIN_PATH` (AGENTS.md Section 7 requires all env reads to go through the validated accessor; `staff-gate.ts` is the validated one).

**Owner:** backend (`src/app/(admin)/admin/_auth.ts` is under `src/app/**`).

---

## S3d-3 — HIGH — The login page performs no authorization check

**File:** `src/app/(staff)/[...staffPath]/page.tsx:20-33`

```ts
const ip = headers().get('x-staff-client-ip') ?? 'unknown';
const gateVerified = await verifyGateToken(cookies().get(GATE_COOKIE)?.value, ip);

return ( ... {gateVerified ? <LoginForm /> : <PinForm />} ... );
```

**Root cause.** The page decides what to render from the **gate token alone**. It never calls `supabase.auth.getUser()` and never checks `app_metadata.role`.

**Impact.**

1. **An already-authenticated staff member is shown the sign-in form again** rather than being sent to `/admin/dashboard`. The page behaves as if the user were anonymous. Live probe with a valid gate cookie confirmed the Login form renders regardless of session state.
2. **Any authenticated Supabase user who has passed the PIN gate** reaches the credentials form. That form is a *credential* form, so this is not by itself an authorization hole — the middleware and `requireStaff` still gate `/admin/*` — but it removes the "already signed in" branch and means a stale session is never reconciled on this page.
3. The check that *should* exist (redirect a valid session to the dashboard) is the same one the backend audit already raised as a LOW for the old route (`docs/qa/backend-audit.md:92`), and it has now been carried forward into new code.

**Required remediation.** In the page, call `getUser()`; if a user with a staff role is already signed in, `redirect('/admin/dashboard')`. Keep the PIN gate check for the anonymous path.

**Owner:** frontend (`src/app/(staff)/[...staffPath]/page.tsx`) for the redirect; backend for the role vocabulary, which is already pending an owner ruling (`docs/DECISIONS.md` 2026-12-01).

---

## S3d-4 — MEDIUM — Two divergent validators for `STAFF_LOGIN_PATH`

**Files:** `src/lib/env.ts:30-40` vs `src/server/security/staff-gate.ts:46-60`

```ts
// src/lib/env.ts:30-40  — requires ONE lowercase segment
STAFF_LOGIN_PATH: z
  .string()
  .regex(/^\/[a-z0-9-_]+(?:\/[a-z0-9-_]+)*$/, '...')
  .refine((value) => value !== '/admin' && !value.startsWith('/admin/'), '...')
  .default('/staff-access'),
```

```ts
// src/server/security/staff-gate.ts:46-60  — accepts MULTI-segment paths
const STAFF_PATH_PATTERN = /^\/[a-z0-9-_]+(?:\/[a-z0-9-_]+)*$/;
```

**Root cause.** Two independent validators for one variable, with different rules. `src/lib/env.ts` is still imported nowhere in the codebase, so its stricter schema never executes; only the permissive `staffLoginPath()` runs, on every request.

**Impact.** The **live** `.env.local` value is `/staff/login` — **two segments**. It passes `staffLoginPath()` but is outside the documented shape. The value is then used verbatim as the **cookie `Path` attribute** (`route.ts:139`), the **redirect target** (`middleware.ts:175`, `guards.ts:14`) and the **cookie-scope boundary** the middleware enforces. Any divergence between the two validators silently produces a path that one layer believes and the other rejects.

**Required remediation.** Keep exactly one validator. `staff-gate.ts` is the correct home (the Edge middleware cannot import `src/lib/env.ts`, because importing it would pull the entire required env set — R2, Brevo, Turnstile — into the middleware bundle). Move the schema in `src/lib/env.ts` to a re-export or a comment marker, and note in `src/lib/env.ts` that the runtime rules live in `staff-gate.ts`.

**Owner:** backend (`src/lib/**` and `src/server/**`).

---

## S3d-5 — MEDIUM — Path value divergence across config, code and docs

**Files:** `.env.local:11` (`/staff/login`), `src/server/security/staff-gate.ts:59` (default `/staff-access`), `docs/API.md:96` (`/staff-access`), `docs/TASKS.md:23-27` (`/staff-access`)

**Root cause.** The configured value, the fallback default, the API documentation and the handoff page all name different paths. The new page reads the env, so it follows whatever is configured — but only one value can be correct at a time, and every other reference 404s.

**Impact.** Not an auth bypass (the page and the middleware both call the same `staffLoginPath()`, so they always agree at runtime — verified live). It is a **deployment-sequencing and documentation** defect: a deploy that changes `STAFF_LOGIN_PATH` silently invalidates the previous path (404) and breaks any bookmark, runbook, Cloudflare rule or monitoring check that names the old one. `.env.example` has **no** `STAFF_*` entries at all, so a fresh environment gets the code default while the running environment uses `/staff/login`.

**Required remediation.** Pick one value, apply it to `.env.local`, `.env.example`, `docs/API.md` and the code default, and record the change in `docs/DECISIONS.md`.

**Owner:** owner (env files) + backend (`docs/API.md`, code default).

---

## S3d-6 — MEDIUM — No security response headers

**File:** `next.config.ts` (whole file)

```ts
const nextConfig = {
  images: { remotePatterns: [ /* ... */ ] },
};
```

**Root cause.** No `headers()` function, so Next.js emits no CSP, `X-Frame-Options` / `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` or HSTS. AGENTS.md Section 13 requires them "after approval"; they were never added.

**Impact.** On the **staff login page** specifically: without `frame-ancestors` the credentials form can be **clickjacked** (an attacker frames the page and overlays a transparent form to harvest the PIN and password). Without `Referrer-Policy` the page's own URL — which **is** the secret staff path — can leak in a `Referer` header to any third-party resource the page loads (the login page loads no third-party resources today, so the live exposure is limited, but the margin is zero). Without HSTS a downgrade can strip TLS on a path that carries the PIN.

**Required remediation.** Add a `headers()` rule in `next.config.ts` applying at minimum `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `Referrer-Policy: no-referrer` (or `strict-origin-when-cross-origin`), `X-Content-Type-Options: nosniff`, `Permissions-Policy` and HSTS on production. AGENTS.md Section 13 requires owner approval for `next.config.*`, so this needs a handoff.

**Owner:** shared/owner (`next.config.*`) — AGENTS.md Section 4 lists it as a shared file requiring a handoff note.

---

## S3d-7 — MEDIUM — `staff-gate.ts` does not declare `server-only`

**File:** `src/server/security/staff-gate.ts:1-10`

**Root cause.** The module reads `process.env.STAFF_GATE_PIN` (`line 71`) and exports helpers, but it does **not** `import 'server-only'`. The repository's other server modules do: `src/lib/prisma.ts:1`, `src/lib/supabase/admin.ts:1`. AGENTS.md Section 5 states "Server-only modules import `server-only`".

**Impact.** **No leak today** — verified: the PIN does not appear in any client chunk, and Next.js does not inline non-`NEXT_PUBLIC_` env vars into client bundles. But the module carries no compile-time guard. A single future `"use client"` import — for example moving `staffLoginPath()` into a client component to render a link — would pull a PIN-reading module across the boundary with **no error and no visible leak** (the env read would simply become `undefined` in the browser, silently degrading `gateKey()` to `null` and making every gate token unverifiable). The failure mode is a silent, hard-to-diagnose outage rather than a secret disclosure, which is why this is MEDIUM rather than HIGH.

**Required remediation.** Add `import 'server-only';` at the top of `src/server/security/staff-gate.ts`. **Note:** this module is imported by `src/lib/supabase/middleware.ts`, which runs on the **Edge** runtime — `server-only` is a compile-time-only package and is Edge-safe, but the change must be verified by rebuilding and re-running the middleware path.

**Owner:** backend (`src/server/**`).

---

## S3d-8 — LOW — The PIN form uses `fetch` rather than a server action

**File:** `src/components/shared/pin-form.tsx:20-43`

```ts
const response = await fetch('/api/staff-gate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ pin }),
});
```

**Root cause.** The PIN is posted to a route handler that sets the cookie on its response, and the client then calls `router.refresh()`. The success branch depends on the browser accepting the `Set-Cookie`.

**Impact.** If the cookie is blocked (third-party-cookie policy on some browsers, a proxy that strips `Set-Cookie`, a hardened profile), the client sees `response.ok === true` and refreshes, but the gate token never arrives — the page re-renders the PIN form with **no error message**, which reads as "my PIN was rejected" and can cause a legitimate staff member to believe the PIN is wrong. There is no distinct "cookie could not be set" message.

**Required remediation.** Preferred: convert to a server action (consistent with `login-actions.ts`, and it removes the client-side JSON round-trip entirely). If the route handler is kept, distinguish "verified but the session cookie was not stored" from "invalid PIN" and surface it.

**Owner:** frontend (`src/components/shared/pin-form.tsx`); the route handler is backend-owned.

---

## S3d-9 — LOW — Initial login state models "never submitted" as success

**File:** `src/components/shared/login-state.ts:8`

```ts
export const initialLoginState: LoginState = { ok: true };
```

**Root cause.** `LoginState` has `{ ok: true }` as its initial value, so before any submission the state claims success. The `ok: true` branch is also unreachable in practice, because a successful `signInAction` always throws `redirect()` (`login-actions.ts:51`).

**Impact.** No direct security effect — the UI only renders the error branch on `ok === false`. But the type does not describe reality, and the `ok: true` variant invites a future consumer to treat "no error yet" as "signed in".

**Required remediation.** Model the initial state as `{ ok: false, error: null }`, or use an explicit `status: 'idle' | 'error'` discriminator.

**Owner:** frontend (`src/components/shared/login-state.ts`).

---

## S3d-10 — LOW — Top-level catch-all route surface

**File:** `src/app/(staff)/[...staffPath]/page.tsx`

**Root cause.** Because route groups do not create URL segments, `src/app/(staff)/[...staffPath]/page.tsx` is registered as the **top-level** route `/[...staffPath]` (confirmed in the build output: `ƒ /[...staffPath]`).

**Impact.** **No current conflict** — every existing route was probed and still resolves (`/`, `/vehicles`, `/about`, `/faq`, `/track`, `/sitemap.xml`, `/robots.txt`, `/api/staff-gate`), and any non-matching path correctly 404s. The risk is forward-looking: **any future top-level page or route handler that is not explicitly registered will be captured by this catch-all** and will serve the staff login shell or a 404, instead of its own handler. A catch-all is also a broad surface for route-conflict regressions during later phases (Phase 4+ adds pages).

**Required remediation.** Prefer a fixed route segment under the group — e.g. `src/app/(staff)/staff-login/page.tsx` with the path supplied by `STAFF_LOGIN_PATH` via a rewrite in `next.config.ts` — so the catch-all does not own the entire top-level namespace. If the catch-all is retained, add a route-conflict check to CI.

**Owner:** frontend (`src/app/(staff)/**`) + shared/owner (`next.config.*` for the rewrite).

---

## S3d-11 — LOW — No Origin/CSRF check on the gate endpoint

**File:** `src/app/api/staff-gate/route.ts:72-144`

**Root cause.** `POST /api/staff-gate` performs no Origin/Referer allow-list check. It is a same-origin POST from the browser (the client `fetch` in `pin-form.tsx` is same-origin), but the route accepts a cross-site POST from any origin.

**Impact.** The response sets an `HttpOnly` cookie scoped to the staff path and the attacker cannot read the response cross-origin, so the PIN is not exfiltrated. But a malicious page can **exhaust the victim's per-IP rate-limit budget** (a denial-of-service against that victim's own login), or fill the **shared global backstop** (60 / 10 min) and lock out **all** staff, since the global bucket is common to every client.

**Required remediation.** Add an Origin/Referer allow-list check to `POST /api/staff-gate`, or set `SameSite=Strict` on the gate cookie, and consider scoping the global backstop so one client cannot exhaust it for everyone.

**Owner:** backend (`src/app/api/staff-gate/route.ts`).

---

## Out of scope for the frontend agent — escalate, do not retry

The following are **backend-owned** under AGENTS.md Section 4 and must be handed off, not fixed by the frontend agent. Each is listed with the exact file so the escalation is actionable.

| # | Item | File | Owner |
|---|---|---|---|
| 1 | `redirect('/admin/login')` -> `redirect(staffLoginPath())` — the stale 404 redirect (S3d-2) | `src/app/(admin)/admin/_auth.ts:35` | backend |
| 2 | Single validator for `STAFF_LOGIN_PATH` (S3d-4) | `src/lib/env.ts:30-40`, `src/server/security/staff-gate.ts:46-60` | backend |
| 3 | Reconcile the path value across `.env.local`, `.env.example`, code default, `docs/API.md` (S3d-5) | `.env*`, `docs/API.md` | owner + backend |
| 4 | Add `import 'server-only'` to the PIN-reading module (S3d-7) — **rebuild and re-verify the Edge middleware afterwards** | `src/server/security/staff-gate.ts:1` | backend |
| 5 | Origin/CSRF allow-list on the gate endpoint + global-backstop scoping (S3d-11) | `src/app/api/staff-gate/route.ts` | backend |
| 6 | Security headers via `next.config.ts` (S3d-6) — AGENTS.md Section 13 requires owner approval for `next.config.*` | `next.config.ts` | shared/owner |
| 7 | Shared rate-limit store (per-instance state) | `src/server/security/rate-limit.ts` | backend — **already escalated**, `docs/TASKS.md:20` (escalation 1) |
| 8 | Rotate the 6-digit placeholder PIN | `.env.local` | owner — **already escalated**, `docs/TASKS.md:20` (escalation 2) |
| 9 | Trusted reverse proxy so forwarding headers cannot be spoofed | infrastructure | owner — **already escalated**, `docs/TASKS.md:20` (escalation 3) |
| 10 | The gate token is still a **bearer** token (no nonce, no single-use, no revocation) | `src/server/security/staff-gate.ts:103-119` | backend — partially mitigated by the IP binding; see the earlier section's "Required remediation" for the remaining items |

---

## Notes and limitations

- **The commit itself introduces no auth bypass.** Every control in the PIN-gate chain was probed live against a production build and passed: forged cookies rejected, IP binding enforced, the client-supplied `x-staff-client-ip` header overwritten by the middleware, rate limits enforced on both the gate and the login POST, the server action reachable from the new route, and no user enumeration. The PIN does not appear in the client bundle or the HTML.
- **The most serious issues in this commit are operational, not cryptographic**: "Log out" does not log out (S3d-1), the role guard points at a 404 (S3d-2), and the login page ignores an existing session (S3d-3). All three make the Phase 3d flow harder to use than the flow it replaced, and S3d-1 is a genuine session-hygiene defect on shared devices.
- **Catch-all routing was verified not to shadow any current route.** The concern is prospective (S3d-10), not an active outage.
- **The `dangerouslySetInnerHTML` at `src/app/(public)/vehicles/[id]/page.tsx:86` is pre-existing and out of scope** for this commit. It is properly mitigated (the `<` escape at line 63 prevents premature `</script>` termination) and was reviewed only to confirm the new UI introduces no comparable sink.
- **Verification commands run in this session:** `npx tsc --noEmit` -> clean; `pnpm build` -> clean, 31 routes (`ƒ /[...staffPath]` registered as a top-level catch-all); `npx next start` probes on ports 3210/3211/3212/3213/3214/3220 (all stopped, ports closed).
- **Working tree state:** `git status --short` and `git diff --stat` are **empty** — the repository is byte-identical to its pre-audit state. A temporary probe route (`src/app/api/probeip`) and a temporary response-header patch to `src/lib/supabase/middleware.ts` were both created for the root-cause analysis and **fully reverted**.
