import 'server-only';

import type { DealColumn, DealsStatCard } from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';

// Phase 7a — deals pipeline queries (DESIGN.md Section 8, Admin Screen G).
// Return shapes mirror `dealsBoard` and `dealsStatCards` in
// `src/features/admin/mocks.ts` EXACTLY (same field names, same types) so the
// frontend can swap the mock imports for these functions without touching a
// component.
//
// SCHEMA GAP (verified against prisma/schema.prisma, the ORM view of the live
// database, 2026-12-02): there is **no `deals` table** — and no documents,
// payments or financing tables either, all of which DESIGN.md Section 7 models
// as part of the purchase pipeline. The live tables are `users`, `vehicles`,
// `saved_vehicles`, `bookings`, `enquiries` and `sell_submissions`
// (docs/DATABASE.md Section 2). Creating the deal tables is a schema change
// that needs an owner-approved migration (AGENTS.md Sections 1.7 and 8), which
// is not part of this task — so until that lands, these functions return the
// pipeline's honest empty shape: every stage column present with zero cards,
// every stat at zero. Nothing here is invented: the mock's client names,
// references and KSh figures are SAMPLE design content and are deliberately
// not reproduced.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check) and degrades to
// an honest zero/empty state for non-staff callers.

// The seven local-stock pipeline stages from DESIGN.md Section 7.1, with the
// same column ids and titles the mock board uses (stage names are editable in
// Admin Settings per the design; this list is the mock contract until then).
const DEAL_STAGE_COLUMNS: readonly Omit<DealColumn, 'cards'>[] = [
  { id: 'enquiry-received', title: 'Enquiry Received', count: '0', portfolioValue: 'KSh 0' },
  { id: 'vehicle-reserved', title: 'Vehicle Reserved', count: '0', portfolioValue: 'KSh 0' },
  { id: 'documents-submitted', title: 'Documents Submitted', count: '0', portfolioValue: 'KSh 0' },
  { id: 'payment-financing', title: 'Payment / Financing', count: '0', portfolioValue: 'KSh 0' },
  { id: 'ownership-insurance', title: 'Ownership & Insurance', count: '0', portfolioValue: 'KSh 0' },
  { id: 'final-inspection', title: 'Final Inspection', count: '0', portfolioValue: 'KSh 0' },
  { id: 'completed', title: 'Completed', count: '0', portfolioValue: 'KSh 0' },
];

function emptyBoard(): DealColumn[] {
  return DEAL_STAGE_COLUMNS.map((column) => ({ ...column, cards: [] }));
}

/**
 * The deals board grouped by stage — shape `DealColumn[]` from `dealsBoard`
 * in `src/features/admin/mocks.ts`. Returns the seven stage columns with zero
 * cards until the `deals` table exists (schema gap above).
 */
export async function getDealsPipeline(): Promise<DealColumn[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];
  return emptyBoard();
}

// Zero cards with the same labels, icons and secondary captions as
// `dealsStatCards` in the mocks; every figure is an honest zero while the
// deal tables are missing (the mock's "24 open deals", "+3 vs last mo" etc.
// are SAMPLE design content).
const ZERO_DEALS_STATS: DealsStatCard[] = [
  {
    icon: 'layers',
    primary: { label: 'Open Deals', value: '0', note: 'deals' },
    secondary: { label: 'Portfolio Volume', value: 'KSh 0' },
  },
  {
    icon: 'assignment_late',
    primary: { label: 'Awaiting Documents', value: '0' },
    secondary: { label: 'KRA / NTSA Logbooks', value: 'No records' },
  },
  {
    icon: 'wallet',
    primary: { label: 'Awaiting Payment', value: '0', note: 'deals' },
    secondary: { label: 'Pending Settlement', value: 'KSh 0' },
  },
  {
    icon: 'task',
    primary: { label: 'Completed this Month', value: '0' },
    secondary: { label: 'Handover Satisfaction', value: 'No records' },
  },
];

/**
 * The pipeline summary strip — shape `DealsStatCard[]` from
 * `dealsStatCards` in `src/features/admin/mocks.ts`. Honest zeros until the
 * deal tables exist.
 */
export async function getDealsStats(): Promise<DealsStatCard[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];
  return ZERO_DEALS_STATS;
}
