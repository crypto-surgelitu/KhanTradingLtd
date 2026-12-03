-- Phase 2: add the `photos` column to `sell_submissions`
-- (prisma/schema.prisma model SellSubmission). Photos are stored as an array
-- of storage object URLs, not files: the browser uploads directly to the
-- private `trade-in-photos` bucket (see 20261203120000_add_trade_in_storage_policy.sql)
-- and the form submits the resulting URLs.
--
-- Style matches the live database's introspected convention (camelCase
-- columns). Prisma's String[] @default([]) renders as TEXT[] with an empty
-- array default.
--
-- APPLICATION STATUS: committed 2026-12-03, NOT applied to the live project
-- yet — applying to the remote database needs owner approval (AGENTS.md
-- Section 10.5, same as the other pending migrations).

ALTER TABLE "sell_submissions"
  ADD COLUMN "photos" TEXT[] DEFAULT ARRAY[]::TEXT[];
