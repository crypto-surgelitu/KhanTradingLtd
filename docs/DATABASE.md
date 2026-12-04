# docs/DATABASE.md — KHANS TRADING Ltd data model and access rules

Owner: backend agent (AGENTS.md Section 14). Newest information first.

**Scope note (read this before trusting anything below):** table DDL is
currently *not* in this repository. The live database was introspected into
`prisma/schema.prisma`, which is the ORM view of it, and
`supabase/migrations/` held no table migration until Phase 5a. That is a known
HIGH-severity gap recorded in `docs/TASKS.md` ("`supabase/migrations/` and
`supabase/seed.sql` are both empty while the live database holds 25 vehicle
rows") and it is the reason the `veh_001`-vs-`cuid` mismatch reached a shipped
validator. Nothing in this file is invented: it describes what Phase 5a added,
what Phase 7b added, and what can be verified.

---

## 1. Storage buckets (Phase 5a)

Migration: `supabase/migrations/20261202121500_storage_buckets_and_policies.sql`.

| Bucket | Public | Size limit | Allowed MIME types | Purpose |
|---|---|---|---|---|
| `vehicle-photos` | **yes** | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Listing photography (AGENTS.md Section 8) |
| `client-documents` | **no** | 8 MB | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` | ID, KRA PIN, finance papers, proofs of payment |
| `trade-in-photos` | **no** | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Valuation photos from the public sell/trade-in form (Phase 2) |

Both buckets are created with `insert ... on conflict (id) do update`, so the
migration is safe to re-run. The migration aborts if `storage.objects` does
not have RLS enabled: without it every policy below would be inert and client
documents would be readable through the Storage API.

### Storage policies (`storage.objects`)

Role predicate used by every write policy and by the private bucket's read
policy:

```sql
coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
  in ('ADMIN', 'owner', 'manager', 'accounts', 'sales')
```

`app_metadata` is server-controlled. `user_metadata` is **never** used: the
signed-in user can write it, so trusting it would let any account grant itself
access to client documents (same rule as `src/server/auth/guards.ts`).

| Bucket | `select` | `insert` | `update` | `delete` |
|---|---|---|---|---|
| `vehicle-photos` | `anon`, `authenticated` (public bucket) | staff | staff | staff |
| `client-documents` | staff | staff | staff | staff |
| `trade-in-photos` | staff | `anon` (this bucket only) + staff | staff | staff |

"Staff" is the five-role list above (DESIGN.md Section 7.4 plus the seeded
`ADMIN` value). There is **no** `anon` policy on `client-documents`: absence of
a policy is the default deny. `trade-in-photos` (Phase 2) is the reverse of
`client-documents` on inserts: the anonymous role may upload into that one
bucket so the public sell/trade-in form can upload directly from the browser,
but it has no `anon` read policy, so submitted valuation photos are never
publicly readable.

Access to private objects at runtime is through short-lived signed URLs
(5 minutes), issued by `src/server/storage/photo-uploads.ts` after
`checkStaff()` has passed in the calling action.

### Applied or not?

**Not applied to the live project by Phase 5a.** The file is committed;
running it is a remote-database change that needs the owner's approval
(AGENTS.md Section 10.5). `docs/TASKS.md` tracks it.

### Known gaps (open HIGH, `docs/TASKS.md`)

- **No access trail.** There is no `documents` table and no `audit_log` table,
  so a stored object cannot be linked to a deal, attributed to an uploader or
  audited on read/delete. AGENTS.md Section 8 requires those rows. Recommended
  shape is in the Phase 5a post-audit table in `docs/TASKS.md`.
- **Uploads are staff-guarded, not audited.** `uploadPhoto` / `deletePhoto`
  check the session and role and constrain the object path, but nothing is
  written down.
- **Transport limit vs bucket limit.** The buckets allow 8 MB, while Next 14's
  default server-action body cap is 1 MB; the 1–8 MB band is currently
  unreachable through `uploadPhoto`. Fix belongs in `next.config.mjs` (shared
  file) or an `/api/uploads` route handler.

---

## 2. Table access (verified 2026-12-02 against the live project)

- **Six tables exist in the live database:** `users`, `vehicles`,
  `saved_vehicles`, `bookings`, `enquiries`, `sell_submissions`. Verified with
  `information_schema.tables` on the live project. Nothing else from
  DESIGN.md Section 7 (deals, documents, payments, financing, customers,
  viewings, vehicle requests, cost items, shipments, data requests, updates)
  exists yet.
- **The repository schema is ahead of the live database (Phase 7b):**
  `prisma/schema.prisma` now models `Customer` (`customers`) and `Deal`
  (`deals`) plus their enums, and `supabase/migrations/
  20261202220500_add_customers_and_deals.sql` creates them. **Not applied
  yet** — owner approval required (Section 3 log). Until it is applied, the
  Phase 7b queries in `src/features/deals/queries.ts` and
  `src/features/customers/queries.ts` degrade to their honest empty states
  (the Prisma calls fail and are caught).
- **Vehicle extra fields (Phase 9A):** `prisma/schema.prisma` now models
  `engineSize`, `drivetrain`, `colour`, `seats`, `doors`, `negotiable`,
  `newArrival` and `features` on `Vehicle`, and
  `supabase/migrations/20261204151700_add_vehicle_extra_fields.sql` adds the
  columns. **Not verified as applied**: a direct `prisma db execute` attempt
  hung on the live connection and was stopped, so the owner must apply the
  file and confirm the eight columns. All eight are nullable or have database
  defaults, so `createVehicle` keeps working before and after the migration
  (it sends the new columns only when a value is present).
- **RLS is enabled on all six and there are zero policies on any of them**
  (verified with `pg_class.relrowsecurity` / `pg_policies`). With RLS on and no
  policy, the `anon` and `authenticated` Supabase paths are default-deny: the
  public site cannot read `vehicles` through the Supabase client, and it does
  not try to. This is the desired end state for `users`/`bookings`/`enquiries`/
  `sell_submissions`, but `vehicles` will need explicit published-row policies
  before any browser-side read is added.
- **Application access is Prisma.** Every read and write in `src/features/**`
  goes through Prisma with `DATABASE_URL`, which is the database superuser
  connection, so **Prisma bypasses RLS**. The owner decision on that is still
  open (`docs/DECISIONS.md`, 2026-12-01 "Prisma and RLS"). Until it is ruled,
  every server action and query must keep checking the session and role itself
  via `checkStaff()` / `requireRole()` — which they do.
- **No soft delete in the live database.** No `deletedAt` / `deleted_at` column
  exists in the six live tables. The repository schema defines `deletedAt` on
  `Customer` and `Deal` (Phase 7b) and now on `Payment` and `CostingItem`
  (Phase 3), but those tables are not applied yet (Sections 2.1 and 3).
  AGENTS.md Section 8 requires soft delete for deals, payments, customers and
  documents; the requirement lands with the migrations.

---

## 2.1 Payments, costing and shipments (Phase 3 — schema + migration, not applied)

Added 2026-12-04. `prisma/schema.prisma` models `Payment` (`payments`),
`CostingItem` (`costing_items`) and `Shipment` (`shipments`);
`supabase/migrations/20261204120000_add_payment_costing_shipment.sql` creates
them. **Not applied**: the live database still holds only the six Phase 5a
tables (Section 2), and `payments.dealId` references `deals`, which the
unapplied `20261202220500_add_customers_and_deals.sql` creates. That migration
must be applied first or the foreign key fails.

| Table | Key columns | Foreign key | Indexes |
|---|---|---|---|
| `payments` | `id`, `dealId`, `amount DECIMAL(14,2)`, `method`, `reference`, `note`, `createdAt`, `updatedAt`, `deletedAt` | `dealId -> deals(id)` ON DELETE RESTRICT | `dealId`, `createdAt` |
| `costing_items` | `id`, `vehicleId`, `category`, `description`, `amount DECIMAL(14,2)`, `paid`, `createdAt`, `updatedAt`, `deletedAt` | `vehicleId -> vehicles(id)` ON DELETE RESTRICT | `vehicleId` |
| `shipments` | `id`, `vehicleId`, `status` default `'pending'`, `origin`, `destination`, `vessel`, `eta`, `note`, `createdAt`, `updatedAt` | `vehicleId -> vehicles(id)` ON DELETE RESTRICT | `vehicleId`, `status`, `createdAt` |

RLS is enabled on all three with zero policies (default deny), matching the
existing tables. Prisma bypasses RLS, so the query layer must enforce roles
itself; costing must use `FINANCE_ROLES` because `STAFF_ROLES` includes
`sales` (DESIGN.md Section 7.4).

**Deliberate scope gaps (tracked in `docs/TASKS.md`):** this migration
implements the owner's Phase 3 field list, not the full DESIGN.md Section 7
shape. `Payment` has no `status`, `paidAt`, `proofUrl`, `receivedBy` or
`receiptUrl`; `CostingItem` has no `currency`, `exchangeRate`, `incurredOn` or
`receiptUrl`; `Shipment` has no `supplierRef`, `arrivedAt` or `documents[]` and
uses a free-text `status` rather than the Section 7.2 stage list. `method`,
`category` and `status` are `TEXT` with no enum or CHECK constraint, so the
database does not reject an invalid value.

---

## 3. Migration log

| Date | File | Change | Applied |
|---|---|---|---|
| 2026-12-04 | `20261204151700_add_vehicle_extra_fields.sql` | Adds `engineSize`, `drivetrain`, `colour`, `seats`, `doors`, `negotiable`, `newArrival`, `features` to `vehicles`; single atomic `ALTER TABLE`, `IF NOT EXISTS` so it is safe to re-run | Not verified — the direct apply attempt hung on the live connection; owner must apply and confirm |
| 2026-12-04 | `20261204120000_add_payment_costing_shipment.sql` | Creates `payments`, `costing_items` and `shipments`; FK + lookup indexes; RLS enabled with zero policies (default deny); `deletedAt` on payments and costing items | No — pending owner approval; requires `20261202220500_add_customers_and_deals.sql` first |
| 2026-12-03 | `20261203115800_add_trade_in_photos.sql` | Adds `photos TEXT[] DEFAULT ARRAY[]::TEXT[]` to `sell_submissions` (Phase 2, valuation photo URLs) | No — pending owner approval |
| 2026-12-03 | `20261203120000_add_trade_in_storage_policy.sql` | Creates the private `trade-in-photos` bucket (8 MB, image MIME limit) with an `anon` INSERT-only policy plus staff select/insert/update/delete policies | No — pending owner approval |
| 2026-12-03 | `20261203000000_add_public_auth_trigger.sql` | `handle_new_user()` provisions a public `users` row (role CUSTOMER) for every new `auth.users` insert | No — pending owner approval |
| 2026-12-02 | `20261202220500_add_customers_and_deals.sql` | Creates `customers` and `deals` tables, `CustomerSource` / `DealType` / `DealStage` enums, FK + lookup indexes, RLS enabled on both (zero policies = default deny). Soft-delete `deletedAt` columns on both. | No — pending owner approval |
| 2026-12-02 | `20261202121500_storage_buckets_and_policies.sql` | Creates `vehicle-photos` (public) and `client-documents` (private) buckets and their RLS policies | No — pending owner approval |
