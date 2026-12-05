import 'server-only';

import type { Prisma } from '@prisma/client';
import type {
  ShipmentCard,
  ShipmentChipTone,
  ShipmentColumn,
  ShipmentFooter,
  ShipmentStat,
} from '@/features/admin/mocks';
import { prisma } from '@/lib/prisma';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';

// Phase 4 — real shipments queries (DESIGN.md Sections 7.2 and 8, Admin Screen
// M). Reads the `shipments` table joined to `vehicles`.
//
// The shipments table is committed in `supabase/migrations/` but is not
// applied to the live database yet (docs/DATABASE.md), so Prisma throws there;
// every function catches and returns the honest empty contract instead of
// leaking an internal error (AGENTS.md Sections 7 and 8).
//
// Shipments are logistics data, not costing or payment data, so the guard is
// `STAFF_ROLES` (sales may see inbound stock). Costing and payments stay on
// `FINANCE_ROLES`.

// Neutral fallback so a vehicle without photos never reaches `next/image` with
// an empty src (the known image-fallback gap in docs/TASKS.md).
const VEHICLE_IMAGE_FALLBACK = '/brand/logo-black.png';

type ColumnDef = {
  status: string;
  stage: string;
  dot: ShipmentColumn['dot'];
  chipTone: ShipmentChipTone;
  chipIcon: ShipmentCard['chipIcon'];
};

// The four statuses the Phase 3 schema documents, in pipeline order. The
// free-text `status` column is not constrained, so any other value gets its
// own column instead of being dropped.
const COLUMN_DEFS: ColumnDef[] = [
  {
    status: 'pending',
    stage: 'Pending',
    dot: 'slate',
    chipTone: 'slate',
    chipIcon: 'clock',
  },
  {
    status: 'in_transit',
    stage: 'In Transit',
    dot: 'info',
    chipTone: 'info',
    chipIcon: 'ship',
  },
  {
    status: 'arrived',
    stage: 'Arrived at Port',
    dot: 'champagne',
    chipTone: 'warning',
    chipIcon: 'pin',
  },
  {
    status: 'cleared',
    stage: 'Cleared',
    dot: 'success',
    chipTone: 'champagne',
    chipIcon: 'check',
  },
];

// Board projection: only the shipment columns the card renders, plus the
// vehicle fields needed for its title and thumbnail. `note`, timestamps and
// the vehicle id are not read by the board.
const SHIPMENT_CARD_SELECT = {
  id: true,
  status: true,
  origin: true,
  destination: true,
  vessel: true,
  eta: true,
  vehicle: {
    select: { make: true, model: true, year: true, trim: true, images: true },
  },
} as const satisfies Prisma.ShipmentSelect;

type ShipmentWithVehicle = Prisma.ShipmentGetPayload<{
  select: typeof SHIPMENT_CARD_SELECT;
}>;

function normalizeStatus(status: string): string {
  return status.trim().toLowerCase().replace(/\s+/g, '_');
}

function statusLabel(status: string): string {
  return status
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function shortDate(date: Date): string {
  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function vehicleTitle(vehicle: {
  year: number;
  make: string;
  model: string;
  trim: string | null;
}): string {
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ''}`;
}

function unitLabel(count: number): string {
  return `${count.toLocaleString('en-KE')} ${count === 1 ? 'Unit' : 'Units'}`;
}

function mapShipmentCard(shipment: ShipmentWithVehicle): ShipmentCard {
  const title = vehicleTitle(shipment.vehicle);
  const key = normalizeStatus(shipment.status);
  const definition = COLUMN_DEFS.find((column) => column.status === key);
  const route = [shipment.origin, shipment.destination]
    .filter((part): part is string => Boolean(part))
    .join(' → ');
  const overdue =
    shipment.eta !== null &&
    key !== 'cleared' &&
    shipment.eta.getTime() < Date.now();

  const footer: ShipmentFooter = {
    kind: 'split',
    left: shipment.vessel ?? 'Vessel not recorded',
    leftIcon: 'ship',
    leftTone: 'slate',
    right: shipment.eta ? shortDate(shipment.eta) : 'No ETA',
    rightTone: overdue ? 'danger' : 'ink',
  };

  return {
    id: shipment.id,
    chip: definition?.stage ?? statusLabel(shipment.status),
    chipTone: definition?.chipTone ?? 'slate',
    chipIcon: definition?.chipIcon ?? 'file',
    date: shipment.eta ? `ETA ${shortDate(shipment.eta)}` : 'No ETA',
    dateTone: overdue ? 'danger' : 'slate',
    title,
    sub: route || (shipment.vessel ?? 'Route not recorded'),
    image: shipment.vehicle.images[0] ?? VEHICLE_IMAGE_FALLBACK,
    imageW: 64,
    imageH: 48,
    imageAlt: title,
    footer,
  };
}

/**
 * The shipments pipeline board — one column per status (DESIGN.md Section 7.2
 * pipeline shape), each card shaped exactly like `ShipmentCard` in
 * `src/features/admin/mocks.ts`. The four documented statuses always render
 * (with an honest zero count); unexpected status values get their own column
 * rather than disappearing.
 */
export async function getShipmentPipeline(): Promise<ShipmentColumn[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const rows = await prisma.shipment.findMany({
      orderBy: { createdAt: 'desc' },
      select: SHIPMENT_CARD_SELECT,
    });

    const columns = new Map<string, ShipmentColumn>();
    for (const definition of COLUMN_DEFS) {
      columns.set(definition.status, {
        stage: definition.stage,
        dot: definition.dot,
        count: 0,
        cards: [],
      });
    }
    const extras = new Map<string, ShipmentColumn>();

    for (const row of rows) {
      const key = normalizeStatus(row.status);
      let column = columns.get(key);
      if (!column) {
        column = extras.get(key);
        if (!column) {
          column = {
            stage: statusLabel(row.status),
            dot: 'slate',
            count: 0,
            cards: [],
          };
          extras.set(key, column);
        }
      }
      column.cards.push(mapShipmentCard(row));
      column.count = column.cards.length;
    }

    return [...columns.values(), ...extras.values()];
  } catch {
    return [];
  }
}

/**
 * The shipments summary strip — four cards shaped exactly like `ShipmentStat`
 * in `src/features/admin/mocks.ts`. Counts come from the table; transit
 * duration and duty exposure are not modelled by the Phase 3 schema, so those
 * two cards say so instead of inventing a figure.
 */
export async function getShipmentStats(): Promise<ShipmentStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const now = new Date();
    const inSevenDays = new Date(now.getTime() + 7 * 86_400_000);

    const [inTransit, arrivingSoon, arrived] = await Promise.all([
      prisma.shipment.count({
        where: { status: { equals: 'in_transit', mode: 'insensitive' } },
      }),
      prisma.shipment.count({
        where: {
          status: { equals: 'in_transit', mode: 'insensitive' },
          eta: { gte: now, lte: inSevenDays },
        },
      }),
      prisma.shipment.count({
        where: { status: { equals: 'arrived', mode: 'insensitive' } },
      }),
    ]);

    return [
      {
        label: 'In Transit (Ocean)',
        icon: 'ship',
        value: unitLabel(inTransit),
        bar: 'champagne',
        iconChip: 'champagne',
        lead:
          arrivingSoon > 0
            ? `${arrivingSoon} arriving within 7 days`
            : 'None arriving within 7 days',
        leadTone: arrivingSoon > 0 ? 'success' : 'slate',
        leadIcon: arrivingSoon > 0 ? 'trending' : undefined,
        note: 'Ocean pipeline',
      },
      {
        label: 'At Mombasa Port / CFS',
        icon: 'anchor',
        value: unitLabel(arrived),
        bar: 'info',
        iconChip: 'info',
        lead: arrived > 0 ? 'Awaiting clearance' : 'No units at port',
        leadTone: arrived > 0 ? 'warning' : 'slate',
        leadIcon: arrived > 0 ? 'clock' : undefined,
        note: 'Arrived, not cleared',
      },
      {
        label: 'Avg Transit Duration',
        icon: 'history',
        value: '—',
        bar: 'slate',
        iconChip: 'graphite',
        lead: 'Not tracked',
        leadTone: 'slate',
        note: 'No departure date recorded',
      },
      {
        label: 'Landed Duty Pending',
        icon: 'receipt',
        value: '—',
        bar: 'champagne-dark',
        iconChip: 'tint',
        lead: 'Not tracked',
        leadTone: 'slate',
        note: 'No duty field on shipments',
      },
    ];
  } catch {
    return [];
  }
}
