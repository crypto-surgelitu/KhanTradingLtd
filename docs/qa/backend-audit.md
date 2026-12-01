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
| prisma/schema.prisma | 5–8 | Security — AGENTS.md §8, §15, DESIGN.md §7.4 | **CRITICAL (new, 2026-12-01, Prisma phase 1).** `DATABASE_URL` is the Supabase `postgres` superuser connection string (`.env.example:23`). Prisma connects with that role, so **every Prisma query bypasses Row Level Security**, which is the project's entire authorization model (default-deny RLS + role matrix). No RLS policies exist yet (`supabase/migrations/` is empty), so this path has no enforcement at all: any query missing `where: { userId }` is a full-table read/write. Must be decided before the first real Prisma query ships (detail in §A below). | OPEN |
| package.json + prisma/ | 5–12 | Process/architecture — AGENTS.md §3, §5, §8, §10.8, §14 | **HIGH.** Prisma is a new stack layer with no ADR: `grep -i prisma docs/DECISIONS.md docs/TASKS.md` returns zero hits. AGENTS.md §3 fixes the backend as "Supabase: Postgres, Auth, Storage, RLS" and §8 requires all DDL in `supabase/migrations/` (append-only). Prisma now owns DDL via `prisma migrate` (no `prisma/migrations/` yet, `supabase/migrations/` still empty) = two migration systems, no recorded decision. `docs/DATABASE.md`, `docs/API.md`, `docs/ARCHITECTURE.md` still missing. | OPEN |
| prisma/schema.prisma | 10–171 | Database naming — AGENTS.md §8 | **HIGH.** No `@@map`/`@map` on any model, field or enum. `prisma migrate` will create quoted PascalCase tables (`"User"`, `"Vehicle"`, `"SavedVehicle"`, `"Booking"`, `"Enquiry"`, `"SellSubmission"`) and PascalCase enum types in `public`, violating "Tables and columns `snake_case`", diverging from DESIGN.md §7, and forcing quoted identifiers into every hand-written RLS policy. | RESOLVED 2026-12-01 — table + enum-type names mapped; field-level `@map` added post-verification (row below) |
| prisma/schema.prisma | 131, 132, 158, 103, 94 | Database indexes — AGENTS.md §8 | **HIGH.** FK columns with no index: `Enquiry.vehicleId`, `Enquiry.userId`, `SellSubmission.userId`, `Booking.userId`, `SavedVehicle.vehicleId` (`@@unique([userId, vehicleId])` covers only the `userId` prefix; "who saved this vehicle" scans). §8 requires an index for every foreign key. | RESOLVED 2026-12-01 |
| prisma/schema.prisma | 113 | Database — AGENTS.md §8 | **HIGH.** `Booking.vehicle` uses `onDelete: Cascade`, so deleting a vehicle hard-deletes its customer bookings. §8: financial and customer records are never hard-deleted, and a vehicle with linked records must not be deletable. Inconsistent with `Enquiry`/`SellSubmission`, which correctly use `SetNull` (135, 136, 161). | RESOLVED 2026-12-01 — now `onDelete: Restrict` |
| prisma/schema.prisma | 37 | Database/money — AGENTS.md §8, DESIGN.md §7 | **HIGH.** `Vehicle.price Int` — §8 requires money as `numeric(14,2)` with a currency code, never an integer. No `currency` field on the model. Also contradicts DESIGN.md §7 where `price` is nullable (null → "Ask for price"); here it is required, so price-on-request vehicles cannot be stored. | RESOLVED 2026-12-01 — `Decimal? @db.Decimal(14, 2)` + `priceCurrency` |
| prisma/schema.prisma | 11, 15 | Security/auth — AGENTS.md §3, §8 | **HIGH.** `User` introduces a second identity system: `id String @default(cuid())` plus `hashedPassword String?`. Supabase Auth issues `uuid` ids in `auth.users`; a cuid can never reference them, so `SavedVehicle/Booking/Enquiry/SellSubmission.userId` cannot be joined to the authenticated user without a shadow-account system, and there are now two password stores. Either map `User.id` to the Supabase auth uid (uuid) or drop `hashedPassword` and keep `User` as a profile table keyed by auth uid. | OPEN |
| prisma/schema.prisma | 24–28 | Database/roles — AGENTS.md §8, DESIGN.md §7.4 | **HIGH.** `enum Role { ADMIN STAFF CUSTOMER }` cannot express the approved matrix (owner, manager, accounts, sales, anonymous). Every RLS policy and `requireRole()` gate depends on those four roles; `STAFF` collapses sales + accounts, which is exactly the split that must keep costing/profit invisible to sales. | OPEN — escalated to **CRITICAL** by the owner (`docs/qa/outstanding-findings.md`, 2026-12-01); awaiting ruling on role vocabulary |
| src/lib/env.ts | 3–23 | Validation — AGENTS.md §7 | **MEDIUM.** `DATABASE_URL` is not in the Zod env schema (and `env` is still imported nowhere). Prisma reads `process.env` inside its engine, so a missing or typo'd variable surfaces as a P1012 query error on first request instead of a validated startup failure. §7: env is read only through `src/lib/env.ts`. | OPEN |
| package.json | 5–12, 25 | Config — AGENTS.md §7, §10.5 | **MEDIUM.** No `prisma generate` anywhere: no `postinstall`, no `build: "prisma generate && next build"`, no `db:*` scripts. The generated client is a build artifact; production only gets it if the dependency postinstall happens to run. `prisma` CLI is in `dependencies` (25), shipping CLI + query/schema engines to production; it belongs in `devDependencies`. | RESOLVED 2026-12-01 — `postinstall: prisma generate` added, `prisma` now devDependency (residual note below) |
| .env.example | 23 | Config/ops — AGENTS.md §8 | **MEDIUM.** Placeholder uses the direct port `:5432`. Vercel serverless instances each open a connection → Supabase connection exhaustion. Runtime should use the pooler (`:6543`, `?pgbouncer=true&connection_limit=1`) with a separate `DIRECT_URL` (`:5432`) for migrations; neither is documented. | OPEN |
| .env.example, .env.local, prisma/.env | 21–23 | Config hygiene | **MEDIUM.** `DATABASE_URL` must be maintained in two files (Next.js reads `.env.local`, the CLI reads `prisma/.env`), documented as "keep both in sync" — guaranteed drift. The CLI also loads the root `.env` (verified: `npx prisma --version` prints "Environment variables loaded from .env"), so a single root `.env` serves both and `prisma/.env` could be deleted. | OPEN |
| prisma/schema.prisma | 52–56 | Database indexes — AGENTS.md §8 | **MEDIUM.** Indexed: make+model, status, featured, bodyType, year. Missing the default sorts/filters of DESIGN.md Screen 2: `price` (low→high, high→low), `createdAt` (default "Newest"), `mileage` ("Lowest mileage"). Add `@@index([price])`, `@@index([createdAt])`, `@@index([mileage])` before the list query lands. | RESOLVED 2026-12-01 |
| prisma/schema.prisma | 91–99, 101–116, 125–139, 148–163 | Database — AGENTS.md §8 | **MEDIUM.** `SavedVehicle`, `Booking`, `Enquiry`, `SellSubmission` have `createdAt` but no `updatedAt`. §8 requires `created_at` and `updated_at` with an update trigger on every table; status transitions (enquiry contacted, booking confirmed, sell offer made) are otherwise untraceable. | OPEN |
| prisma/schema.prisma | 101–123 | Schema correctness — DESIGN.md §6C, Screen I | **MEDIUM.** `Booking` cannot represent the specified flow: no `type` (viewing vs test drive), no time slot or duration (`date DateTime` only), no `assignedTo`/staff, and `BookingStatus` is missing `NO_SHOW` which the admin calendar requires. `date` has no `@db.Timestamptz(3)` → Prisma maps `DateTime` to `timestamp(3)` without time zone, so Africa/Nairobi (+03:00) slots shift on a UTC server. | OPEN |
| prisma/schema.prisma | 84–89, 141–146 | Contract — DESIGN.md §7, Screens 2 and 6B | **MEDIUM.** Status vocabularies diverge from the approved model: `VehicleStatus` uses `AVAILABLE/PENDING` where DESIGN.md §7 defines `in_stock/incoming`; `EnquiryStatus` has `RESOLVED/ARCHIVED` where the spec defines `New/Contacted/Closed` (and `New/Sourcing/Found/Closed` for vehicle requests — the `Sourcing`/`Found` states have no home at all). Tracker and admin screens key off these strings; decide before data exists. | OPEN |
| prisma/schema.prisma | 30–57 | Completeness — DESIGN.md §7 | **MEDIUM.** `Vehicle` omits spec'd fields: `drive`, `colour`, `seats`, `doors`, `engineCc`, `features[]`, `conditionNotes`, `negotiable`, `isNewArrival`. Vehicle detail and the admin form both read them. Owner-supplied schema — recorded for confirmation, not as an owner error. | OPEN |
| .env.example | 25–28 | Config — AGENTS.md §7 | **LOW.** `NEXT_PUBLIC_SUPABASE_ANON_KEY` is added but read nowhere (`grep` across `src/` finds only `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `src/lib/env.ts:6`). Two names for one credential invites drift and silent misconfiguration. | OPEN |
| pnpm-workspace.yaml | 1–5 | Config — AGENTS.md §13 | **LOW.** `allowBuilds` is the correct key for pnpm ≥10.26 (verified: `pnpm config list` reads it, engines installed, `prisma` CLI runs) — not a bug. But the entries are unversioned, so any future major bump of `prisma`/`@prisma/client` runs its install scripts automatically. Use version matchers and re-review on upgrade. | OPEN |
| prisma/schema.prisma | 91–99 | Schema correctness | **LOW.** No guard against double-booking one vehicle in one slot, and `Booking` stores `customerName/Email/Phone` beside an optional `userId` with no `Customer` model link (DESIGN.md §7), so the same buyer re-enters details per booking and de-duplication needs a backfill later. | OPEN |
| src/lib/prisma.ts | 1–10 | Structure | **INFO.** Correct as written: `import 'server-only'` and the standard `globalThis` dev singleton. Imported nowhere yet (`grep` → self-reference only), so it is dead code until Phase 2. No `log:` config — if query logging is enabled, keep it off client bundles and public logs (Prisma errors include raw query parameters, i.e. personal data, §8). | OPEN |
| prisma/schema.prisma | 1–3 | Config | **INFO.** No `output` in the generator, so with pnpm the client generates inside the store path (`node_modules/.pnpm/@prisma+client@6.19.3_*/node_modules/.prisma/client`, verified). Works locally; an explicit `output` is more portable for Vercel/monorepo builds. | OPEN |
| .gitignore | 3–4 | Security — AGENTS.md §8 | **MEDIUM (new, 2026-11-29 re-audit).** Only `.env` and `.env.local` are ignored. Other `.env*` variants (`.env.production`, `.env.development`, `.env.staging`, …) are **not** gitignored — verified with `git check-ignore -v .env.production .env.development.local .env.staging` (exit 1, none matched). AGENTS.md §8 requires all `.env*` files except `.env.example` to be gitignored. No secret is currently tracked (only `.env` exists locally and it is ignored), but a future `.env.production` would be committable. Fix: replace the two entries with `.env*` plus `!.env.example`. | OPEN |
| prisma/schema.prisma | 1–208 (all models) | Database naming — AGENTS.md §8 | **MEDIUM (new, 2026-12-01 verification round).** Partial fix only. `@@map` now names the tables `users`, `vehicles`, `saved_vehicles`, `bookings`, `enquiries`, `sell_submissions` and the enum types `role`, `fuel_type`, `transmission`, `body_type`, `vehicle_status`, `booking_status`, `enquiry_status`, `sell_status` — correct. But **no field carries `@map`**, so `prisma migrate`/`db push` will still emit camelCase columns (`"createdAt"`, `"updatedAt"`, `"vehicleId"`, `"userId"`, `"priceCurrency"`, `"customerName"`, `"bodyType"`, `"fuelType"`, `"vehicleMake"`, …) in quoted identifiers. §8 requires columns `snake_case`, and hand-written RLS policies against those tables would need quoted camelCase. Fixed post-verification 2026-12-01: `@map("snake_case")` applied to every multi-word field. Re-verified: `prisma validate` valid, `prisma generate` exit 0, `typecheck` exit 0, `build` exit 0. | RESOLVED 2026-12-01 |
| package.json | 12, 35–48 | Config — AGENTS.md §7, §10.5 | **LOW (new, 2026-12-01 verification round).** `postinstall: "prisma generate"` now exists (correct), but it invokes the `prisma` CLI which now lives in `devDependencies`. Under `pnpm install --prod`, `--ignore-scripts`, or a CI that prunes dev deps before postinstall, the script is a no-op or fails and no client is generated while `tsconfig.json` `skipLibCheck: true` hides it from typecheck. `build` is still plain `next build`. Add `"build": "prisma generate && next build"` (belt and braces) and decide the production-install story. | OPEN |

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
| prisma/schema.prisma | 23, 31, 66, 76, 84, 97, 106, 119, 139, 148, 168, 177, 197 | Database naming — AGENTS.md §8 | `@@map` added to all 6 models (`users`, `vehicles`, `saved_vehicles`, `bookings`, `enquiries`, `sell_submissions`) and all 8 enums (`role`, `fuel_type`, `transmission`, `body_type`, `vehicle_status`, `booking_status`, `enquiry_status`, `sell_status`). Table and enum-type names are now snake_case. **Column-level `@map` still absent** — tracked as a new OPEN row. | main agent | 2026-12-01 |
| prisma/schema.prisma | 117, 135, 136, 163, 164, 194 | Database indexes — AGENTS.md §8 | Missing FK indexes added: `SavedVehicle @@index([vehicleId])`, `Booking @@index([userId])` + `@@index([vehicleId])`, `Enquiry @@index([vehicleId])` + `@@index([userId])`, `SellSubmission @@index([userId])`. `SavedVehicle.userId` remains covered by the `@@unique([userId, vehicleId])` prefix. | main agent | 2026-12-01 |
| prisma/schema.prisma | 134 | Database — AGENTS.md §8 | `Booking.vehicle` changed `onDelete: Cascade` → `onDelete: Restrict`. Deleting a vehicle with bookings now fails instead of silently destroying customer booking records. | main agent | 2026-12-01 |
| prisma/schema.prisma | 41–42 | Database/money — AGENTS.md §8, DESIGN.md §7 | `Vehicle.price` changed `Int` → `Decimal? @db.Decimal(14, 2)` (money rule satisfied, and nullable so "Ask for price" is representable) and `priceCurrency String @default("KES")` added. | main agent | 2026-12-01 |
| prisma/schema.prisma | 57–64 | Database indexes — AGENTS.md §8 | Default sort/filter indexes added on `Vehicle`: `@@index([price])`, `@@index([mileage])`, `@@index([createdAt])`, matching DESIGN.md Screen 2 sorts (price asc/desc, lowest mileage, newest). | main agent | 2026-12-01 |
| package.json | 12, 44 | Config — AGENTS.md §7, §10.5 | `"postinstall": "prisma generate"` added; `prisma` CLI moved from `dependencies` to `devDependencies` (pinned `6.19.3`), `@prisma/client` stays in `dependencies` (`^6.19.3`, resolved 6.19.3). CLI engines no longer ship in the production dependency set. Residual `build`-script note tracked as a new OPEN row. | main agent | 2026-12-01 |

---

## Audit log — 2026-12-01 (verification round: Prisma Phase 1 fixes, backend-auditor subagent)

Read-only verification of the 8 fixes applied after the Phase 1 audit. Scope: `prisma/schema.prisma`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.env.example`, `.env.local`, `prisma/.env`. Source files were **not** modified by this audit.

**Verdict: 8 of 8 claimed fixes are present in the working tree (1 partial — see item 1). 2 new residual rows opened (1 MEDIUM, 1 LOW). No escalated item was closed.**

| # | Claimed fix | Result | Evidence |
|---|---|---|---|
| 1 | `@@map` snake_case on all 6 models + enums | **PASS (partial)** | `users`, `vehicles`, `saved_vehicles`, `bookings`, `enquiries`, `sell_submissions`; enums `role`, `fuel_type`, `transmission`, `body_type`, `vehicle_status`, `booking_status`, `enquiry_status`, `sell_status` (8 enums exist, not 6 — all mapped). **No field-level `@map`**, so columns stay camelCase → new MEDIUM row. |
| 2 | Missing FK indexes + Vehicle sort indexes | **PASS** | `Booking` 135–136, `Enquiry` 163–164, `SellSubmission` 194, `SavedVehicle` 117 (`@@unique` already covered `userId` prefix). `Vehicle` 62–64 adds price/mileage/createdAt. |
| 3 | `Booking.vehicle` Cascade → Restrict | **PASS** | schema.prisma:134 `onDelete: Restrict`. `SavedVehicle.vehicle` stays `Cascade` (115) — correct, a save is not a customer record. |
| 4 | `Vehicle.price` → `Decimal? @db.Decimal(14, 2)` + `priceCurrency` | **PASS** | schema.prisma:41–42. Also fixes the "price on request" gap and the nullable-price contradiction with DESIGN.md §7. |
| 5 | `prisma` → devDependencies, `@prisma/client` in dependencies, both 6.19.3 | **PASS** | package.json:44 `"prisma": "6.19.3"`; :17 `"@prisma/client": "^6.19.3"`. `npx prisma --version` → prisma 6.19.3 / @prisma/client 6.19.3. |
| 6 | `postinstall: prisma generate` | **PASS** | package.json:12. `npx prisma generate` → "✔ Generated Prisma Client (v6.19.3)", exit 0. Residual: CLI is a devDependency while the script runs on install → new LOW row. |
| 7 | `pnpm.overrides` effect → 3.22.1, deepmerge-ts → 8.0.0, advisories cleared | **PASS** | pnpm-workspace.yaml:6–8. `pnpm why effect` → `effect@3.22.1` (single version, via `prisma → @prisma/config@6.19.3`); `pnpm why deepmerge-ts` → `8.0.0` (single). `pnpm audit` output contains **no** `effect` and **no** `deepmerge-ts` entry — both advisories cleared. Lockfile resolves one version of each (`deepmerge-ts@8.0.0` at lines 1431 + 4598, `effect@3.22.1` at 1510 + 4661). |
| 8 | `?sslmode=require` in `.env.example`, `.env.local`, `prisma/.env` | **PASS** | All three: `postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres?sslmode=require`. Only the TLS half is fixed — the URL is **still the `postgres` superuser on direct `:5432`**, so the CRITICAL RLS row and the MEDIUM pooler row below remain OPEN by design (owner-escalated). |

### Verification commands (this session)

- `npx prisma validate` → "The schema at prisma\schema.prisma is valid 🚀", exit 0.
- `npx prisma generate` → client regenerated to `node_modules/.pnpm/@prisma+client@6.19.3_*/node_modules/@prisma/client`, exit 0.
- `npx prisma --version` → prisma 6.19.3 / @prisma/client 6.19.3 (windows engine). Still prints "Environment variables loaded from .env" **and** "…from prisma\.env" — the duplicated-`DATABASE_URL` MEDIUM row is unchanged.
- `pnpm why effect`, `pnpm why deepmerge-ts` → one version each (3.22.1 / 8.0.0).
- `pnpm audit` → no `effect`/`deepmerge-ts` entries. **Overall repo audit unchanged at 47 advisories (3 low, 23 moderate, 14 high, 7 critical)**, all from pre-existing packages (`next@14.2.35`, `vitest`, `tinypool`, `cross-spawn`, `postcss`, `vite`) and already tracked in `docs/qa/security-audit.md`. Not attributable to this round; the pre-existing Next.js upgrade decision still blocks the criticals.
- `pnpm exec tsc --noEmit --incremental false` → exit 0, no output. Note `skipLibCheck: true` still means the Prisma client types are not actually checked.
- Housekeeping note (no action required): `.pnpm` holds stale `effect@3.20.0/3.21.0/4.1.4` and `deepmerge-ts@7.1.5/8.0.2` directories left from earlier installs; `pnpm why` and `pnpm-lock.yaml` confirm they are **not** in the current graph. A `pnpm store prune` would remove them.

### Escalated items — confirmed still logged, not re-raised

1. **Prisma bypasses RLS via the `postgres` superuser** — CRITICAL, Active Issues row `prisma/schema.prisma | 5–8` OPEN; `docs/qa/outstanding-findings.md:22`.
2. **Second migration system with no ADR** — HIGH, Active Issues row `package.json + prisma/` OPEN; a Section 19 *proposal* now exists at `docs/DECISIONS.md:7` but it is unapproved and `prisma/migrations/` still does not exist while `supabase/migrations/` is still empty; `outstanding-findings.md:23`.
3. **`User.id` cuid + `hashedPassword` (second identity system)** — HIGH, Active Issues row `prisma/schema.prisma | 11, 15` OPEN; `outstanding-findings.md:24`.
4. **`enum Role` cannot express DESIGN.md §7.4** — escalated to CRITICAL, row annotated in place; `outstanding-findings.md:25`. Still `ADMIN/STAFF/CUSTOMER`.

### Still OPEN from the Phase 1 audit (unchanged by this round)

`DATABASE_URL` outside `env.ts`; direct `:5432` instead of the pooler + no `DIRECT_URL`; duplicated `DATABASE_URL` across two env files; missing `updatedAt` on `SavedVehicle`/`Booking`/`Enquiry`/`SellSubmission`; `Booking` model cannot represent viewings/test drives (no `type`, no slot, no `NO_SHOW`, `DateTime` without `Timestamptz`); status vocabularies diverge from DESIGN.md §7; `Vehicle` still missing 9 spec'd fields (`drive`, `colour`, `seats`, `doors`, `engineCc`, `features[]`, `conditionNotes`, `negotiable`, `isNewArrival`); unused `NEXT_PUBLIC_SUPABASE_ANON_KEY`; unversioned `allowBuilds` matchers; no double-booking guard / no `Customer` link; `.gitignore` still only ignores `.env` and `.env.local`.

**Soft delete (`deletedAt`) is now more urgent, not less:** `Booking`/`Enquiry`/`SellSubmission` became harder to delete (`Restrict`) or must survive (`SetNull`), and money is now a `Decimal`, so the model is converging on "never hard-delete" — but no `deletedAt` exists on any table yet. Adding it before the first migration costs nothing; after data exists it needs a backfill (unchanged from the Phase 1 note, recorded here again because the FK change moved this direction).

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

> **Correction (2026-12-01):** `prisma/` is no longer absent. Phase 1 of the mock-data replacement added a Prisma layer (`prisma/schema.prisma`, `prisma/.env`, `src/lib/prisma.ts`) plus `DATABASE_URL` wiring. See the audit below; the "Supabase-only, no Prisma" assumption in earlier entries is superseded.

---

## Audit log — 2026-12-01 (Prisma Phase 1 of 5, backend-auditor subagent)

Read-only audit of the Prisma layer only. Frontend files were **not** audited.

**Files in scope:** `prisma/schema.prisma` (new), `prisma/.env` (new), `src/lib/prisma.ts` (new), `.env.local` (new), `.env.example` (appended), `pnpm-workspace.yaml` (modified), `package.json` (modified by `pnpm add`).
**Files checked but not modified:** `src/lib/supabase/{client,server,admin,middleware}.ts`, `src/lib/env.ts` (unchanged — relevant because of the env-handling rules).

**Result: 1 CRITICAL, 7 HIGH, 10 MEDIUM, 3 LOW, 2 INFO.** All recorded as OPEN rows in the Active Issues table.

### §A — The one finding that blocks Phase 2: Prisma bypasses RLS

`prisma/schema.prisma:5–8` uses `url = env("DATABASE_URL")`; the placeholder in `.env.example:23` and both local env files is the Supabase **superuser** string (`postgresql://postgres:...@db.[ref].supabase.co:5432/postgres`).

Consequence, stated plainly:

- AGENTS.md §8 and §15 make RLS the enforcement point: "Row Level Security is enabled on every table, default deny… Costing and profit data is invisible to `sales` and to the public, enforced by RLS, not by the UI", plus "Every server action and route handler checks authentication and role itself".
- A connection owned by `postgres` is **not subject to RLS**. So every future `prisma.vehicle.findMany()` in this repo will read every row regardless of policy, and `prisma.deal.delete()` would succeed regardless of policy.
- Today this is not exploitable: nothing imports `src/lib/prisma.ts` (grep: self-reference only) and there are no tables. It becomes exploitable on the first query written, silently, with no test failing.
- Two extra consequences worth naming now: (1) `SUPABASE_SERVICE_ROLE_KEY` handled carefully in `src/lib/supabase/admin.ts` becomes decorative if the same data is reachable through Prisma; (2) `docs/DATABASE.md`'s future "RLS policy summary" would describe policies that the main data path ignores.

Options, for the owner to choose (this is a design decision, not a code fix — recorded, not applied):

1. **Prisma as an admin-only path.** Prisma is used only behind `requireRole()` with an explicit role argument on every call, RLS covers the Supabase client path, and a written rule forbids Prisma in any public/client-facing read. Cheapest; depends entirely on human discipline.
2. **Prisma with an RLS-aware transaction wrapper.** Open a transaction, `SET LOCAL role authenticated; SET LOCAL request.jwt.claims = ...`, then query. Preserves RLS, but needs a per-request wrapper, a non-superuser role, and tests to prove the `SET LOCAL` actually applies — meaningful work.
3. **Keep RLS authoritative, use Prisma only for migrations/DDL**, and do runtime reads/writes through the Supabase client (`src/lib/supabase/server.ts`) that already carries the JWT. Least new risk, but the Prisma client then adds little value.

Whichever is chosen must land in `docs/DECISIONS.md` with the reason, per §10.8.

### Severity roll-up

| Severity | Count | Themes |
|---|---|---|
| CRITICAL | 1 | Prisma bypasses RLS (§A) |
| HIGH | 7 | No ADR / dual migration systems; PascalCase tables; 5 missing FK indexes; `Cascade` deletes customer bookings; money as `Int`; second auth system (cuid + hashedPassword); role enum cannot express §7.4 |
| MEDIUM | 10 | `DATABASE_URL` outside `env.ts`; no `prisma generate` in scripts; `prisma` in `dependencies`; direct 5432 connection; duplicated `DATABASE_URL` across two env files; missing price/createdAt/mileage indexes; missing `updatedAt` on 4 tables; `Booking` model cannot represent viewings; status vocabulary vs DESIGN.md; `Vehicle` missing 9 spec'd fields |
| LOW | 3 | Unused `NEXT_PUBLIC_SUPABASE_ANON_KEY`; unversioned `allowBuilds` matchers; no double-booking guard / no `Customer` link |
| INFO | 2 | `prisma.ts` unused (dead until Phase 2), no log config; no generator `output` |

### What is genuinely well done

- `src/lib/prisma.ts` follows the documented shape: `import 'server-only'` first line, `globalThis`-cached client, re-assignment only outside production. No `process.env` read in application code, no credentials in source.
- Back-relations were added correctly: `Enquiry.user` (135–136) and `SellSubmission.user` (161) use `userId String?` + `onDelete: SetNull`, which is the right behaviour for customer records that must survive account deletion. `Enquiry.vehicle` (135) is `SetNull` too.
- `SavedVehicle` uses `@@unique([userId, vehicleId])` (98) — the right constraint, prevents duplicate saves at the DB level rather than in application code.
- `Vehicle.vin String? @unique` (46) is safe in Postgres: unique indexes permit multiple `NULL`s, so several vehicles without a VIN coexist.
- Prisma pinned to 6.x with `url = env(...)` intact is consistent with the stated constraint (Prisma 7 removed datasource URLs without `prisma.config.ts`).

### Verification run this session (all read-only)

- `npx prisma validate` → "The schema at prisma\schema.prisma is valid 🚀".
- `npx prisma --version` → prisma 6.19.3 / @prisma/client 6.19.3, Windows engines installed. Output also printed "Environment variables loaded from .env" **and** "…from prisma\.env", which is the evidence for the duplicated-`DATABASE_URL` finding.
- `node -e "require('@prisma/client')"` → loaded; models present: `user,vehicle,savedVehicle,booking,enquiry,sellSubmission`. Generated client lives at `node_modules/.pnpm/@prisma+client@6.19.3_*/node_modules/.prisma/client` (pnpm store) — pre-generation only exists locally.
- `pnpm config list` → `allowBuilds` is read by pnpm (pnpm 12.x); `onlyBuiltDependencies` undefined. Cross-checked against the pnpm docs: `allowBuilds` was added in v10.26 and replaces `onlyBuiltDependencies`. **Not a defect.**
- `git check-ignore -v prisma/.env` → matched `.gitignore:3:.env` (exit 0). **No secret is committable**; `git status` shows `?? prisma/` but only `schema.prisma` is untracked content.
- `npx tsc --noEmit --incremental false` → exit 0. Note this does **not** prove the Prisma types are sound: `tsconfig.json:6` sets `skipLibCheck: true`, so `@prisma/client/index.d.ts` (`export * from '.prisma/client/default'`) is not type-checked. A CI run without a prior `prisma generate` would still pass typecheck and fail at runtime.
- `pnpm lint`, `pnpm test`, `pnpm build` → **not run**: read-only audit, no tests exist.

### Checks that passed (no issue)

- **Secrets:** no credentials, tokens or connection strings written into source. Both env files hold the literal placeholder `[YOUR-PASSWORD]` / `[YOUR-PROJECT-REF]`; `.env.example` is names + placeholders only (§8 satisfied).
- **Parameterisation / injection:** no raw SQL, no `$queryRaw`, no string-built SQL anywhere in the new files. Prisma's typed API is used exclusively — nothing to parameterise yet.
- **N+1:** not assessable — no queries exist. The schema's array fields (`Vehicle.images`) are read whole, so no per-row relation loading is implied.
- **`structuredClone`-free correctness of the singleton:** confirmed standard Next.js dev-HMR pattern; no leak of a client across HMR boundaries.
- **Root-cause note on the two "required fixes":** `Enquiry.userId`/`SellSubmission.userId` back-relations were genuinely required (Prisma validation fails without a back-relation), and `prisma validate` now passes. Correct fix, correct `onDelete`.

### Not in scope / deferred (recorded, not raised as issues)

- Soft delete (`deletedAt`) on `Vehicle`/`User`/enquiries — AGENTS.md §8 requires it; the owner scoped it out of Phase 1. Adding it to populated tables later needs a backfill migration, so the earlier it lands the cheaper it is.
- Deal, Payment, Document, Financing, CostItem, Shipment, Viewing, VehicleRequest, DataRequest, Update, Customer models (DESIGN.md §7) — not present. Phase 1 deliberately covers stock, bookings, enquiries, sell submissions and saved vehicles only.
- No `src/app/api/**` route handlers or server actions consume Prisma yet, so the HTTP-status and Zod-boundary rules (§7) remain **not assessable** — unchanged from the 2026-11-29 baseline.
- Auth guards (`src/server/auth/guards.ts`) still read role from user-editable `user_metadata`; unresolved from the baseline and now doubly important because `prisma/schema.prisma:24–28` is a second, incompatible role source.

