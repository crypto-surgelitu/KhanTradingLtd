-- Phase 9A: extra vehicle specification and merchandising fields
-- (DESIGN.md Section 7 Vehicle model; prisma/schema.prisma Vehicle).
--
-- Adds eight columns to the existing `vehicles` table:
--   engineSize, drivetrain, colour, seats, doors, negotiable, newArrival,
--   features
--
-- One statement on purpose: PostgreSQL applies it atomically. `IF NOT EXISTS`
-- makes the file safe to re-run if an earlier apply attempt is ever in doubt.
--
-- APPLICATION STATUS: committed 2026-12-04, NOT VERIFIED as applied.
--   * `npx prisma migrate dev` must not be run: there is no `prisma/migrations`
--     history, so Prisma detects drift against the live database and offers
--     to reset it (data loss).
--   * `npx prisma migrate deploy` would apply nothing: it reads
--     `prisma/migrations`, which does not exist.
--   * `npx prisma db execute --file <this file>` was attempted; the connection
--     to the live database hung for 150+ seconds and the process was stopped
--     with no output. The database is not reachable from the agent
--     environment, so the result cannot be verified. Because the statement is
--     atomic, the table is either fully migrated or unchanged; the
--     `IF NOT EXISTS` clauses make a re-apply safe either way.
--   * OWNER: apply this file through the Supabase workflow (SQL editor or
--     CLI) once connectivity is available, and confirm the eight columns.
--     Then re-introspect `prisma/schema.prisma` so ORM and database agree.
--   * `createVehicle` includes the Phase 9A columns only when a value is
--     present, so the Add Vehicle form keeps working until this file is
--     applied.

ALTER TABLE "vehicles"
    ADD COLUMN IF NOT EXISTS "engineSize" TEXT,
    ADD COLUMN IF NOT EXISTS "drivetrain" TEXT,
    ADD COLUMN IF NOT EXISTS "colour" TEXT,
    ADD COLUMN IF NOT EXISTS "seats" INTEGER,
    ADD COLUMN IF NOT EXISTS "doors" INTEGER,
    ADD COLUMN IF NOT EXISTS "negotiable" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "newArrival" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "features" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
