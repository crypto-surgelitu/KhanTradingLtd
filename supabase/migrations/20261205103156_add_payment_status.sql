-- Payment approval status (DESIGN.md Section 7 Payment.status; Admin Screen K).
--
-- Additive and idempotent: creates the "PaymentStatus" enum when missing, adds
-- "status" with a NOT NULL default (the one existing payments row backfills to
-- PENDING_VERIFICATION), adds "approvedAt" for the approval timestamp, and
-- indexes the filter/sort column the payments screen will use.
--
-- Values follow DESIGN.md Section 7 exactly:
--   pending_verification, confirmed, failed, refunded.
-- "Approve" is the pending_verification -> confirmed transition implemented by
-- approvePayment in src/features/admin/actions.ts.
--
-- RLS posture is unchanged: the table stays RLS-enabled with zero policies
-- (default deny). The application data path is Prisma behind
-- checkStaff(FINANCE_ROLES); sales never reaches payment data (DESIGN.md
-- Section 7.4, AGENTS.md Section 8).
--
-- Applied to the live project on 2026-12-05 with owner approval, and recorded
-- in supabase_migrations.schema_migrations by the Supabase tooling.

DO $$
BEGIN
  CREATE TYPE "PaymentStatus" AS ENUM (
    'PENDING_VERIFICATION',
    'CONFIRMED',
    'FAILED',
    'REFUNDED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION';

ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "approvedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "payments_status_idx" ON "payments"("status");
