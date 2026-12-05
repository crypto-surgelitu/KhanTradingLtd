-- Single-row business settings (DESIGN.md Admin Screen F; prisma/schema.prisma
-- model Settings, mapped to `settings`).
--
-- Applied to the live project on 2026-12-05 with owner approval and recorded
-- as version 20261205105454 by the Supabase tooling. The file name matches the
-- recorded version so the repo and supabase_migrations.schema_migrations stay
-- in lockstep.
--
-- The row is seeded with a fixed id
-- (00000000-0000-0000-0000-000000000001) so saveSettings can upsert the same
-- row atomically instead of racing a read-then-create. The contact fields are
-- placeholders, not invented business facts (AGENTS.md Section 2): the owner
-- replaces them with the real values from the settings screen.
--
-- RLS is enabled with zero policies (default deny), matching every other
-- table. The application data path is Prisma behind checkStaff; per-role
-- policies land with the policy pass.

CREATE TABLE IF NOT EXISTS "settings" (
    "id" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Nairobi',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "notifyEnquiries" BOOLEAN NOT NULL DEFAULT true,
    "notifyBookings" BOOLEAN NOT NULL DEFAULT true,
    "notifyReservations" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- Default deny, matching every other table (AGENTS.md Section 8). The app
-- path is Prisma behind checkStaff; no per-role policies exist yet.
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;

-- One default row. Placeholders, not invented business facts (AGENTS.md
-- Section 2): the owner replaces them with the real values.
INSERT INTO "settings" (
    "id", "businessName", "phone", "whatsapp", "email", "address", "city", "country"
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'KHANS TRADING Ltd',
    '[PHONE]',
    '[WHATSAPP]',
    '[EMAIL]',
    '[ADDRESS]',
    'Mombasa',
    'Kenya'
)
ON CONFLICT ("id") DO NOTHING;
