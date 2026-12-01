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
