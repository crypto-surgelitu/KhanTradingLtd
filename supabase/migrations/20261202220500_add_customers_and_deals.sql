-- Phase 7b: customers and deals tables (DESIGN.md Section 7 and Section 7.1,
-- prisma/schema.prisma models Customer and Deal).
--
-- Style matches the live database as introspected into prisma/schema.prisma:
-- snake_case tables, camelCase columns, PascalCase enum type names, TEXT
-- primary keys (app-generated cuids), TIMESTAMP(3) timestamps, and
-- DECIMAL(14,2) money columns (never floats, AGENTS.md Section 8).
--
-- APPLICATION STATUS: committed 2026-12-02, NOT applied to the live project
-- yet — applying to the remote database needs owner approval (AGENTS.md
-- Section 10.5, same as the Phase 5a storage migration). Prisma (the app's
-- data path) bypasses RLS and reads through the ORM, so the app queries
-- degrade to their honest empty states until this file is applied.

-- Soft delete is the removal strategy for customer and deal rows
-- (AGENTS.md Section 8: financial and customer records are never hard-deleted).

CREATE TYPE "CustomerSource" AS ENUM ('WEBSITE', 'SHOWROOM', 'REFERRAL', 'WHATSAPP', 'SOURCING');

CREATE TYPE "DealType" AS ENUM ('LOCAL_STOCK', 'IMPORT');

CREATE TYPE "DealStage" AS ENUM ('ENQUIRY_RECEIVED', 'VEHICLE_RESERVED', 'DOCUMENTS_SUBMITTED', 'PAYMENT_FINANCING', 'OWNERSHIP_INSURANCE', 'FINAL_INSPECTION', 'COMPLETED');

CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "kraPin" TEXT,
    "vip" BOOLEAN NOT NULL DEFAULT false,
    "source" "CustomerSource",
    "notificationPrefs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "deals" (
    "id" TEXT NOT NULL,
    "reference" TEXT,
    "customerId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "type" "DealType" NOT NULL DEFAULT 'LOCAL_STOCK',
    "stage" "DealStage" NOT NULL DEFAULT 'ENQUIRY_RECEIVED',
    "assignedToUserId" TEXT,
    "agreedPrice" DECIMAL(14,2),
    "depositPaid" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "balanceDue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "onHold" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "deals_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "deals_reference_key" ON "deals"("reference");

CREATE INDEX "deals_customerId_idx" ON "deals"("customerId");
CREATE INDEX "deals_vehicleId_idx" ON "deals"("vehicleId");
CREATE INDEX "deals_stage_idx" ON "deals"("stage");
CREATE INDEX "deals_assignedToUserId_idx" ON "deals"("assignedToUserId");

CREATE INDEX "customers_email_idx" ON "customers"("email");
CREATE INDEX "customers_name_idx" ON "customers"("name");

-- A vehicle with linked deals cannot be hard-deleted (AGENTS.md Section 8);
-- customers with linked deals likewise stay as records (soft delete).
ALTER TABLE "deals" ADD CONSTRAINT "deals_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "deals" ADD CONSTRAINT "deals_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "deals" ADD CONSTRAINT "deals_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS on every table, default deny (AGENTS.md Section 8). This matches the
-- live database's current posture on its six existing tables (RLS enabled,
-- zero policies). Per-role policies land together with the policy pass for
-- those tables; Prisma (the app's superuser data path) bypasses RLS and the
-- Supabase anon/authenticated paths stay denied by default.
ALTER TABLE "customers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "deals" ENABLE ROW LEVEL SECURITY;
