-- Phase 3: payments, costing_items and shipments tables (DESIGN.md Section 7,
-- Sections 7.2 and 7.3; prisma/schema.prisma models Payment, CostingItem and
-- Shipment).
--
-- Style matches the live database as introspected into prisma/schema.prisma:
-- snake_case tables, camelCase columns, TEXT primary keys (app-generated
-- cuids), TIMESTAMP(3) timestamps, and DECIMAL(14,2) money columns (never
-- floats, AGENTS.md Section 8). Payment and CostingItem carry deletedAt
-- because financial rows are soft-deleted only (AGENTS.md Section 8).
--
-- APPLICATION STATUS: committed 2026-12-04, NOT applied by the agent.
--   * This file must be applied AFTER 20261202220500_add_customers_and_deals.sql:
--     "payments"."dealId" references "deals", which that migration creates.
--     The live project does not have that migration recorded as applied, so
--     applying this file alone fails on the missing foreign-key target.
--   * `prisma migrate dev` is NOT used: the project has no prisma/migrations
--     history, so Prisma would detect drift against the live database and
--     offer to reset it (data loss). The project's migration home is
--     supabase/migrations, applied by the owner (AGENTS.md Sections 8 and
--     10.5), exactly like the two 2026-12-02/12-03 migrations.
--   * After applying, re-introspect prisma/schema.prisma so the database and
--     the Prisma data model stay in lockstep.
--
-- RLS on every table, default deny (AGENTS.md Section 8). This matches the
-- live database's current posture (RLS enabled, zero policies); per-role
-- policies land with the policy pass. Prisma (the app's superuser data path)
-- bypasses RLS, and the Supabase anon/authenticated paths stay denied.

CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" TEXT NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "costing_items" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "costing_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shipments" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "origin" TEXT,
    "destination" TEXT,
    "vessel" TEXT,
    "eta" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "payments_dealId_idx" ON "payments"("dealId");
CREATE INDEX "payments_createdAt_idx" ON "payments"("createdAt");

CREATE INDEX "costing_items_vehicleId_idx" ON "costing_items"("vehicleId");

CREATE INDEX "shipments_vehicleId_idx" ON "shipments"("vehicleId");
CREATE INDEX "shipments_status_idx" ON "shipments"("status");
CREATE INDEX "shipments_createdAt_idx" ON "shipments"("createdAt");

-- A deal with recorded payments cannot be hard-deleted (it is soft-deleted
-- instead); a vehicle with cost items or shipments cannot be hard-deleted
-- either (AGENTS.md Section 8).
ALTER TABLE "payments" ADD CONSTRAINT "payments_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "costing_items" ADD CONSTRAINT "costing_items_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "costing_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "shipments" ENABLE ROW LEVEL SECURITY;
