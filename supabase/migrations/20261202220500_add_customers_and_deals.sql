-- Phase 7b FINAL (idempotent): customers + deals.
-- Safe to re-run. Skips anything that already exists.

-- Enums (Postgres has no "CREATE TYPE IF NOT EXISTS", so guarded via DO block)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CustomerSource') THEN
    CREATE TYPE "CustomerSource" AS ENUM ('WEBSITE','SHOWROOM','REFERRAL','WHATSAPP','SOURCING');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DealType') THEN
    CREATE TYPE "DealType" AS ENUM ('LOCAL_STOCK','IMPORT');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DealStage') THEN
    CREATE TYPE "DealStage" AS ENUM ('ENQUIRY_RECEIVED','VEHICLE_RESERVED','DOCUMENTS_SUBMITTED','PAYMENT_FINANCING','OWNERSHIP_INSURANCE','FINAL_INSPECTION','COMPLETED');
  END IF;
END $$;

-- Tables
CREATE TABLE IF NOT EXISTS "customers" (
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

CREATE TABLE IF NOT EXISTS "deals" (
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

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "deals_reference_key" ON "deals"("reference");
CREATE INDEX IF NOT EXISTS "deals_customerId_idx" ON "deals"("customerId");
CREATE INDEX IF NOT EXISTS "deals_vehicleId_idx" ON "deals"("vehicleId");
CREATE INDEX IF NOT EXISTS "deals_stage_idx" ON "deals"("stage");
CREATE INDEX IF NOT EXISTS "deals_assignedToUserId_idx" ON "deals"("assignedToUserId");
CREATE INDEX IF NOT EXISTS "customers_email_idx" ON "customers"("email");
CREATE INDEX IF NOT EXISTS "customers_name_idx" ON "customers"("name");

-- Foreign keys (guarded so re-runs don't error)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'deals_customerId_fkey') THEN
    ALTER TABLE "deals" ADD CONSTRAINT "deals_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'deals_vehicleId_fkey') THEN
    ALTER TABLE "deals" ADD CONSTRAINT "deals_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'deals_assignedToUserId_fkey') THEN
    ALTER TABLE "deals" ADD CONSTRAINT "deals_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- RLS (idempotent by nature)
ALTER TABLE "customers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "deals" ENABLE ROW LEVEL SECURITY;
-- Phase 3 FINAL (idempotent): payments + costing_items + shipments.
-- Safe to re-run. Skips anything that already exists.

CREATE TABLE IF NOT EXISTS "payments" (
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

CREATE TABLE IF NOT EXISTS "costing_items" (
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

CREATE TABLE IF NOT EXISTS "shipments" (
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

-- Indexes
CREATE INDEX IF NOT EXISTS "payments_dealId_idx" ON "payments"("dealId");
CREATE INDEX IF NOT EXISTS "costing_items_vehicleId_idx" ON "costing_items"("vehicleId");
CREATE INDEX IF NOT EXISTS "shipments_vehicleId_idx" ON "shipments"("vehicleId");
CREATE INDEX IF NOT EXISTS "shipments_status_idx" ON "shipments"("status");

-- Foreign keys (guarded)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'payments_dealId_fkey') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'costing_items_vehicleId_fkey') THEN
    ALTER TABLE "costing_items" ADD CONSTRAINT "costing_items_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'shipments_vehicleId_fkey') THEN
    ALTER TABLE "shipments" ADD CONSTRAINT "shipments_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- RLS
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "costing_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "shipments" ENABLE ROW LEVEL SECURITY;