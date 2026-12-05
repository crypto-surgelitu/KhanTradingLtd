import 'server-only';

import type { Prisma, VehicleStatus as DbVehicleStatus } from '@prisma/client';
import type {
  CostingLineItem,
  CostingMarginTone,
  CostingRow,
  StatusTone,
} from '@/features/admin/mocks';
import { formatCurrency } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { checkStaff, FINANCE_ROLES } from '@/server/auth/guards';
import { recordId } from '@/server/validation';

// Phase 4 — real costing queries (DESIGN.md Section 7.3 and Section 8, Admin
// Screen L). Reads `costing_items` joined to `vehicles`.
//
// SECURITY: every function checks `FINANCE_ROLES`, never `STAFF_ROLES`.
// `STAFF_ROLES` includes `sales`, and costing and profit must be invisible to
// sales (DESIGN.md Section 7.4; AGENTS.md Section 8). `checkStaff` requires the
// role list for exactly this reason.
//
// The costing tables are committed in `supabase/migrations/` but are not
// applied to the live database yet (docs/DATABASE.md), so Prisma throws there;
// every function catches and returns the honest empty contract rather than
// leaking an internal error (AGENTS.md Sections 7 and 8).

// Neutral fallback so a vehicle without photos never reaches `next/image` with
// an empty src (the known image-fallback gap in docs/TASKS.md). This is a real
// asset, not a fabricated vehicle photo.
const VEHICLE_IMAGE_FALLBACK = '/brand/logo-black.png';

const STATUS_LABEL: Record<DbVehicleStatus, string> = {
  AVAILABLE: 'In Stock',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  PENDING: 'Incoming',
};

const STATUS_TONE: Record<DbVehicleStatus, StatusTone> = {
  AVAILABLE: 'success',
  RESERVED: 'warning',
  SOLD: 'muted',
  PENDING: 'info',
};

// DESIGN.md Section 7.3 categories, keyed by the values the Phase 3 schema
// documents. Unknown values fall back to the raw string.
const CATEGORY_LABEL: Record<string, string> = {
  purchase: 'Purchase price',
  shipping: 'Freight and shipping',
  duty: 'Duty and taxes',
  clearing: 'Clearing and port charges',
  prep: 'Repairs and reconditioning',
};

function amountLabel(amount: number): string {
  return amount.toLocaleString('en-KE', { maximumFractionDigits: 0 });
}

function shortDate(date: Date): string {
  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function daysInStock(createdAt: Date): number {
  return Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / 86_400_000));
}

/** DESIGN.md yield bands used by the costing screen: healthy ≥12%, thin 5–11%. */
function marginTone(marginPct: number): CostingMarginTone {
  if (marginPct >= 12) return 'success';
  if (marginPct >= 5) return 'warning';
  return 'danger';
}

function vehicleTitle(vehicle: {
  year: number;
  make: string;
  model: string;
  trim: string | null;
}): string {
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ''}`;
}

// List projection: the ledger row renders the vehicle thumbnail, so `images`
// is kept. `description`, `features` and the specification columns the table
// never reads stay out of the payload; only cost amounts are joined.
const COSTING_LEDGER_VEHICLE_SELECT = {
  id: true,
  year: true,
  make: true,
  model: true,
  trim: true,
  vin: true,
  price: true,
  status: true,
  createdAt: true,
  images: true,
  costingItems: {
    where: { deletedAt: null },
    select: { amount: true },
  },
} satisfies Prisma.VehicleSelect;

/**
 * The costing ledger — one row per vehicle that has at least one live cost
 * item, shaped exactly like `CostingRow` in `src/features/admin/mocks.ts`.
 * Landed cost is the sum of the vehicle's non-deleted cost items; profit and
 * margin are derived from the vehicle asking price. A vehicle without an
 * asking price reports "Ask for price" and dash placeholders instead of a
 * made-up margin.
 */
export async function getCostingLedger(): Promise<CostingRow[]> {
  const staff = await checkStaff(FINANCE_ROLES);
  if (!staff.ok) return [];

  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { costingItems: { some: { deletedAt: null } } },
      orderBy: { createdAt: 'desc' },
      select: COSTING_LEDGER_VEHICLE_SELECT,
    });

    return vehicles.map((vehicle) => {
      const landed = vehicle.costingItems.reduce(
        (sum, item) => sum + Number(item.amount),
        0,
      );
      const asking = vehicle.price === null ? null : Number(vehicle.price);
      const profit = asking === null ? null : asking - landed;
      const marginPct =
        asking === null || asking === 0 || profit === null
          ? null
          : (profit / asking) * 100;
      const title = vehicleTitle(vehicle);

      return {
        title,
        // The schema has no stock-reference column: use the VIN when present,
        // otherwise a readable suffix of the cuid. Never invented.
        stockRef: vehicle.vin ?? `#${vehicle.id.slice(-6).toUpperCase()}`,
        // No sourcing-origin column exists yet.
        origin: '—',
        days: `${daysInStock(vehicle.createdAt)}d`,
        landed: amountLabel(landed),
        asking: asking === null ? 'Ask for price' : amountLabel(asking),
        profit:
          profit === null
            ? '—'
            : `${profit >= 0 ? '+' : ''}${amountLabel(profit)}`,
        margin: marginPct === null ? '—' : `${marginPct.toFixed(1)}%`,
        marginTone: marginPct === null ? 'warning' : marginTone(marginPct),
        status: STATUS_LABEL[vehicle.status],
        statusTone: STATUS_TONE[vehicle.status],
        action: 'Open Sheet',
        image: vehicle.images[0] ?? VEHICLE_IMAGE_FALLBACK,
        imageAlt: title,
      };
    });
  } catch {
    return [];
  }
}

const vehicleIdSchema = recordId('Select a valid vehicle.');

/**
 * A vehicle's cost-sheet line items — shaped exactly like `CostingLineItem` in
 * `src/features/admin/mocks.ts`. The id is validated before it reaches Prisma;
 * an invalid or unknown id returns an empty sheet.
 */
export async function getCostSheet(
  vehicleId: unknown,
): Promise<CostingLineItem[]> {
  const staff = await checkStaff(FINANCE_ROLES);
  if (!staff.ok) return [];

  const parsed = vehicleIdSchema.safeParse(vehicleId);
  if (!parsed.success) return [];

  try {
    const items = await prisma.costingItem.findMany({
      where: { vehicleId: parsed.data, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });

    return items.map((item, index) => ({
      index: index + 1,
      title: item.description,
      note: CATEGORY_LABEL[item.category] ?? item.category,
      verified: item.paid,
      amount: formatCurrency(Number(item.amount)),
      date: shortDate(item.createdAt),
      // No receipt column exists yet (docs/TASKS.md), and the item id is the
      // only stable reference the table carries.
      attachment: '—',
      reference: item.id.slice(-8).toUpperCase(),
    }));
  } catch {
    return [];
  }
}
