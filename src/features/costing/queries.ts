import 'server-only';

import type { CostingLineItem, CostingRow } from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { recordId } from '@/server/validation';

// NEEDS-BACKEND: costing table missing from schema (DESIGN.md Section 7.3 and
// Section 8, Admin Screen L). prisma/schema.prisma has no `Costing`,
// `CostItem` or related model, and the `vehicles` table holds no cost
// columns — so nothing here is derived or faked: a vehicle's asking price is
// not a cost sheet, and the mock's landed-cost figures, FX locks and receipt
// references are SAMPLE design content that must never be reproduced
// (AGENTS.md Section 2). These functions return the honest empty contract
// with the exact mock types, so the swap-in point is ready the moment an
// owner-approved costing migration lands.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check).

/**
 * The costing ledger — shape `CostingRow[]` from `costingRows` in
 * `src/features/admin/mocks.ts`. Honest empty array until the costing tables
 * exist.
 */
export async function getCostingLedger(): Promise<CostingRow[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  return [];
}

const vehicleIdSchema = recordId('Select a valid vehicle.');

/**
 * A vehicle's cost-sheet line items — shape `CostingLineItem[]` from
 * `costingLineItems` in `src/features/admin/mocks.ts`. The id is validated so
 * the contract stays honest even while the table is missing; returns an
 * empty array until the costing tables exist.
 */
export async function getCostSheet(
  vehicleId: unknown,
): Promise<CostingLineItem[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const parsed = vehicleIdSchema.safeParse(vehicleId);
  if (!parsed.success) return [];

  return [];
}
