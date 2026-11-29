# Backend QA Audit Log
<!-- Main agent reads this at the start of every session to fix issues -->

Audit run: 2026-11-29 (read-only baseline audit, backend-auditor subagent)
Scope scanned: `src/app/api/`, `src/lib/`, `src/lib/supabase/`, `src/server/`, `src/middleware.ts`, `supabase/`, plus the backend-relevant boundaries in `src/features/` and `src/app/(admin)/`. `prisma/` was scanned and is **absent** (expected: this is a Supabase project, not Prisma).

## Scope findings (state of the backend)

The backend layer is **not yet built**. Verified in this session:

- `src/app/api/` contains only `.gitkeep` placeholders (`uploads/`, `webhooks/`). **Zero route handlers.**
- **Zero server actions** (`"use server"` appears nowhere in `src/`). No `features/*/actions.ts`, `queries.ts`, `schemas.ts` or `types.ts` exist. All screens render labelled SAMPLE mocks (handoffs tracked in `docs/TASKS.md`).
- `supabase/migrations/` and `supabase/tests/` contain only `.gitkeep`. **No schema, no RLS policies, no indexes, no audit log, no SQL tests.** `supabase/seed.sql` is empty (0 bytes).
- `src/types/database.ts` is a hand-written stub marked GENERATED with an empty `Tables` map.
- No unit tests (`*.test.ts`) and no Playwright specs (`tests/` empty).
- Missing docs (noted per AGENTS.md Section 1): `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`. Root `ARCHITECTURE.md` and `INTEGRATIONS.md` exist instead.

Consequences for the audit categories: **query efficiency (N+1, indexes, parameterisation) is not assessable** — no database queries exist, and no string-concatenated SQL exists anywhere. **HTTP status-code handling is not assessable** — no route handlers exist. The findings below are the real, present issues in the code that does exist, plus gates that must land before the first backend write.

## Active Issues
| File | Line | Rule Violated | Description | Status |
|------|------|---------------|-------------|--------|
| src/server/auth/guards.ts | 21 | Security — AGENTS.md §8, DESIGN.md §7.4 | **HIGH (design flaw).** Role is read from `user.user_metadata?.role` and cast `as Role` without validation. `user_metadata` is editable by the authenticated user themselves via Supabase `auth.updateUser()`, so any signed-in user could self-assign `owner` once guards are wired. Role must come from `app_metadata` (service-controlled) or an RLS-protected profiles table, validated with Zod. | OPEN |
| src/server/auth/guards.ts | 6–27 | Security — AGENTS.md §8, §13 | **HIGH (before wiring).** `requireAuth`/`requireRole` are defined but called from **nowhere** (grep verified). All 13 admin pages — including costing, payments, customers and settings — render with no auth or role check. Today they expose only mock data, but no server-side gate exists anywhere. | OPEN |
| src/middleware.ts | 4–12 | Security — AGENTS.md §13 | **MEDIUM.** Middleware only refreshes the Supabase session (`updateSession`); there is no `/admin/*` protection or redirect. Admin routes are publicly reachable. AGENTS.md requires middleware **and** server-side checks; neither exists. | OPEN |
| src/lib/supabase/admin.ts | 1–14 | Security — AGENTS.md §5, §8 | **MEDIUM.** Service-role client module has no `import 'server-only'`, so nothing prevents it being imported into a client component. The key is not `NEXT_PUBLIC_` (it would be undefined client-side, not leaked), but the module must be server-only guarded. Env is also read via `process.env…!` bypassing `env.ts`. | OPEN |
| src/lib/env.ts | 25 | Validation — AGENTS.md §7 | **MEDIUM.** `env` is exported but **never imported anywhere** — the Zod startup validation never runs. All four Supabase clients read `process.env` directly with non-null assertions (server.ts:8–9, client.ts:5–6, middleware.ts:12–13, admin.ts:6–7), violating "env read only through src/lib/env.ts". Missing vars would fail at runtime with raw errors instead of a validated startup failure. | OPEN |
| supabase/migrations/ | — | Database — AGENTS.md §8 | **HIGH (phase gate).** No migrations exist: no tables, no RLS (default-deny unverifiable), no indexes, no `updated_at` triggers, no soft-delete, no audit log. Must land with policy tests before any real data is written. Tracked as NEEDS-BACKEND in docs/TASKS.md. | OPEN |
| supabase/tests/ | — | Testing — AGENTS.md §9 | No RLS/policy SQL tests exist. Every new table must ship with public-denied / per-role tests. | OPEN |
| src/server/auth/guards.ts | 11, 24 | Error handling — AGENTS.md §7 | **LOW.** `requireAuth` uses `redirect()` (page-only; wrong for server actions/route handlers, which need typed 401/403 results) and `requireRole` throws a raw `Error`. No internal detail leaks today, but the shape violates the typed `{ ok:false, error }` contract. | OPEN |
| src/types/database.ts | 12–18 | Types — AGENTS.md §8 | **LOW.** Hand-written stub labelled "GENERATED — DO NOT EDIT" with empty `Tables`. Supabase clients typed against it provide no query type-safety. Regenerate via `supabase gen types` after the first migration; never hand-edit. | OPEN |
| next.config.mjs | 7 | Config — AGENTS.md §7 (next/image) | **LOW.** `hostname: 'media.[DOMAIN]'` is a literal placeholder, not a valid hostname; `next/image` will reject R2 media at runtime. Security headers (§13) are also absent — pending owner approval, so noted, not a violation. | OPEN |
| src/lib/format.ts | 6 | Content — DESIGN.md §1 | **LOW (already tracked).** `.replace('KES','KSh')` is a no-op when ICU localises to `Ksh`, so currency casing is ICU-version dependent (local vs Vercel). Existing NEEDS-BACKEND entry in docs/TASKS.md. | OPEN |
| supabase/seed.sql | 1 | Database — AGENTS.md §8 | **LOW.** Empty file; no clearly-fake seed data for local development. | OPEN |
| src/server/notifications/types.ts | 1–23 | Structure — AGENTS.md §5, §7 | **INFO.** No `import 'server-only'`; interface-only (no provider implementation yet) and no Zod validation of `NotificationPayload`. Fine as a contract stub; validate payloads when the provider lands. | OPEN |
| src/app/(public)/vehicles/[id]/page.tsx | 55 | Security (advisory) — AGENTS.md §13 | **INFO.** `dangerouslySetInnerHTML` JSON-LD is a static mock object today (safe, commented). When wired to DB data, `JSON.stringify` does not escape `</script>` sequences — escape `<` as `<` at that point. | OPEN |
| src/features/vehicles/mocks.ts | 359–360 | Validation — AGENTS.md §7 | **INFO.** The app's only Zod boundary. Schema itself is sound (coercion, `.catch` defaults, min/max bounds). On any invalid param, `safeParse` fails and **all** filters silently reset to defaults, dropping valid ones too. Acceptable degradation; consider per-field catch when the real schema lands. | OPEN |
| src/app/(public)/faq/page.tsx | 33–34 | Validation — AGENTS.md §7 | **INFO.** `q` search param is type-checked and trimmed but has no Zod schema or length cap. In-memory filter over static content, so risk is minimal; add a schema when FAQ content becomes dynamic. | OPEN |
| (all public forms) | — | Security — AGENTS.md §8 | **PHASE GATE.** No Turnstile verification, rate limiting, or OTP hashing exists anywhere — expected, since no submission endpoints exist yet. Every NEEDS-BACKEND handoff in docs/TASKS.md already requires these; they must land with the first server action, not after. | OPEN |
| .gitignore | 3–4 | Security — AGENTS.md §8 | **MEDIUM (new, 2026-11-29 re-audit).** Only `.env` and `.env.local` are ignored. Other `.env*` variants (`.env.production`, `.env.development`, `.env.staging`, …) are **not** gitignored — verified with `git check-ignore -v .env.production .env.development.local .env.staging` (exit 1, none matched). AGENTS.md §8 requires all `.env*` files except `.env.example` to be gitignored. No secret is currently tracked (only `.env` exists locally and it is ignored), but a future `.env.production` would be committable. Fix: replace the two entries with `.env*` plus `!.env.example`. | OPEN |

## Passed checks (no issues found)

- **Secrets:** no secrets, keys or tokens in code. `.env` exists locally but is gitignored and **not tracked** (verified `git ls-files`); `.env.example` is names-only. `SUPABASE_SERVICE_ROLE_KEY` is not `NEXT_PUBLIC_` and appears only in `env.ts` and the server-side `admin.ts`.
- **SQL injection / parameterisation:** no raw SQL anywhere in `src/` (no string-concatenated SQL, no `.rpc()` calls). Nothing to parameterise yet.
- **N+1 / query efficiency:** no database queries exist; the only list query is the in-memory mock `searchVehicleList` (filter → sort → slice, page size 9) — correct and bounded.
- **Type hygiene:** no `any`, no `@ts-ignore`, no `console.log` in the audited scope.
- **Cookie/session handling:** `src/lib/supabase/server.ts` and `middleware.ts` follow the standard `@supabase/ssr` pattern (try/catch around cookie writes from Server Components, `getUser()` for session refresh).

## Verification

- `pnpm exec tsc --noEmit --incremental false` — **passed** (no errors; run read-only, no build-info written).
- `pnpm lint`, `pnpm test`, `pnpm build` — **not run**: read-only audit; no test files exist to run.

## Resolved Issues
| File | Line | Rule Violated | Description | Fixed By | Date |
|------|------|---------------|-------------|----------|------|

---

## Audit log — 2026-11-29 (baseline re-verification, backend-auditor subagent)

Read-only baseline audit re-run against commit `9e7ca6e` (working tree: no source changes since the earlier audit today; only `.opencode/prompts/*`, `Edits.md` and this file modified).

**Result: every Active Issue above was independently re-verified in source this session and remains OPEN. One new issue found and added (`.gitignore` incomplete `.env*` coverage, MEDIUM).**

Re-verified this session (evidence):
- `src/app/api/` still contains only `.gitkeep` (uploads, webhooks). Zero route handlers; zero `"use server"` in `src/`. No `features/*/actions.ts|queries.ts|schemas.ts|types.ts` — only `mocks.ts` files.
- `supabase/migrations/` and `supabase/tests/` still `.gitkeep`-only; `seed.sql` still 0 bytes. No schema, RLS, indexes or SQL tests.
- `requireAuth`/`requireRole` still called from nowhere (grep across `src/`); no `getUser`/guard/`adminClient` usage in `src/app/(admin)/`. Role still read from user-editable `user_metadata` with an unvalidated `as Role` cast (guards.ts:21).
- `src/lib/env.ts` still never imported; all four Supabase clients still read `process.env…!` directly (admin.ts:6–7, client.ts:5–6, middleware.ts:12–13, server.ts:8–9). No `import 'server-only'` anywhere in `src/`.
- `src/middleware.ts` still session-refresh only; no `/admin` protection.
- Secrets scan (key/token/JWT patterns across `src/`, `supabase/`, `next.config.mjs`): clean. `.env.example` names-only; `.env` untracked (`git ls-files`). Service-role key not `NEXT_PUBLIC_`.
- No raw SQL, no `.rpc()`, no string-concatenated queries. Query efficiency / N+1 and HTTP status-code handling remain **not assessable** (no queries, no handlers). Only Zod boundaries: `env.ts` (never executed) and the mock `vehicleListSearchSchema` in `features/vehicles/mocks.ts`.
- No `any`, `@ts-ignore`, `@ts-expect-error` or `console.log` in `src/lib`, `src/server`, `src/app/api`.
- `next.config.mjs` placeholder hostname `media.[DOMAIN]` and `formatCurrency` `.replace('KES','KSh')` ICU-casing issue unchanged.

Checks run this session:
- `pnpm exec tsc --noEmit --incremental false` — **passed** (exit 0).
- `git check-ignore -v .env.production .env.development.local .env.staging` — exit 1 (none ignored) → new MEDIUM issue recorded above.
- `pnpm lint`, `pnpm test`, `pnpm build` — not run: read-only audit; no test files exist.

Missing docs re-confirmed: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md` do not exist (root `ARCHITECTURE.md` / `INTEGRATIONS.md` exist instead). `prisma/` absent — expected, this is a Supabase project.
