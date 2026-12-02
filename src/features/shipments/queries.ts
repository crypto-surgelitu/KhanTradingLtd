import 'server-only';

import type { ShipmentColumn, ShipmentStat } from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';

// NEEDS-BACKEND: shipments table (DESIGN.md Section 7.2) — there is no
// `Shipment` model and no columns for supplier/vessel/ETA/carrier/stage
// anywhere in the schema (verified against prisma/schema.prisma). Nothing
// here is faked from the `vehicles` table: a vehicle with status PENDING is
// an inventory state ("incoming stock"), not a shipment record, and mapping
// it into `ShipmentCard`/`ShipmentColumn` would invent supplier references,
// vessels, ETAs and stages (AGENTS.md Section 2). The mock's vessel names,
// port berths, KRA states and KSh figures are SAMPLE design content and are
// deliberately not reproduced.
//
// These functions return the honest empty contract with the exact mock return
// types, so the swap-in point is ready the moment the shipments migration
// lands. Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check).

/**
 * The shipments pipeline board — shape `ShipmentColumn[]` from
 * `shipmentBoard` in `src/features/admin/mocks.ts`. Honest empty array until
 * the shipments table exists.
 */
export async function getShipmentPipeline(): Promise<ShipmentColumn[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  // Empty until the shipments migration lands (see the header note).
  return [];
}

// The four summary cards with the same labels, icons, bars and chips as
// `shipmentStats` in the mocks; every figure is an honest zero/blank while
// the shipments table is missing.
const ZERO_SHIPMENT_STATS: ShipmentStat[] = [
  {
    label: 'In Transit (Ocean)',
    icon: 'ship',
    value: '0',
    bar: 'champagne',
    iconChip: 'champagne',
    lead: 'No records',
    leadTone: 'slate',
    note: 'No shipments table yet.',
  },
  {
    label: 'At Mombasa Port / CFS',
    icon: 'anchor',
    value: '0',
    bar: 'info',
    iconChip: 'info',
    lead: 'No records',
    leadTone: 'slate',
    note: 'No shipments table yet.',
  },
  {
    label: 'Avg Transit Duration',
    icon: 'history',
    value: '—',
    bar: 'slate',
    iconChip: 'graphite',
    lead: 'No records',
    leadTone: 'slate',
    note: 'No shipments table yet.',
  },
  {
    label: 'Landed Duty Pending',
    icon: 'receipt',
    value: 'KSh 0',
    bar: 'champagne-dark',
    iconChip: 'tint',
    lead: 'No records',
    leadTone: 'slate',
    note: 'No shipments table yet.',
  },
];

/**
 * The shipments summary strip — shape `ShipmentStat[]` from `shipmentStats`
 * in `src/features/admin/mocks.ts`. Honest zero cards until the shipments
 * table exists.
 */
export async function getShipmentStats(): Promise<ShipmentStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  return ZERO_SHIPMENT_STATS;
}
