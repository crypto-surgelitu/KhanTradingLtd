import 'server-only';

import { z } from 'zod';
import type {
  Booking,
  BookingStatus,
  DealStage,
  Enquiry,
  EnquiryStatus,
  PaymentStatus,
  Prisma,
  Settings,
  Vehicle,
  VehicleStatus as DbVehicleStatus,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { formatCurrency } from '@/lib/format';
import {
  fuelToDisplay,
  statusToUi,
  transmissionToDisplay,
} from '@/lib/vehicles';
import { checkStaff, FINANCE_ROLES, STAFF_ROLES } from '@/server/auth/guards';
import type {
  DashboardStat,
  EnquiryRow,
  InventoryRow,
  RecentVehicle,
  ShipmentRow,
  StatusTone,
  ViewingRow,
} from './mocks';

// Phase 6a/6c — real admin dashboard and inventory queries (DESIGN.md Section 8,
// Admin Screens B and C). The return shapes below mirror
// `src/features/admin/mocks.ts` EXACTLY (same field names, same types) so the
// frontend can swap `import { dashboardStats } from './mocks'` for
// `await getDashboardStats()` without touching a component. Sample values in
// the mocks (names, phone numbers, "Target 112%", duty notes) are design
// content and are intentionally NOT reproduced: every value here comes from
// the live tables, and anything the schema cannot hold degrades to an honest
// label instead of a made-up number.
//
// Every function validates its own caller with checkStaff (AGENTS.md Section 8:
// the admin layout guard is never the only check) and degrades to an honest
// zero/empty state when the caller is not staff or the database is
// unreachable — no invented figures, no internal errors leaked.

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function relativeTime(iso: Date): string {
  const minutes = Math.max(1, Math.round((Date.now() - iso.getTime()) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function shortDate(iso: Date): string {
  return iso.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Nairobi (EAT) day window — the server may run on UTC (Vercel). */
function eatDayWindow(now: Date): { start: Date; end: Date } {
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return {
    start: new Date(`${day}T00:00:00.000+03:00`),
    end: new Date(`${day}T23:59:59.999+03:00`),
  };
}

function monthStart(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

// ---------------------------------------------------------------------------
// Dashboard (Admin Screen B) — shape: DashboardStat[] from admin mocks
// ---------------------------------------------------------------------------

/**
 * The four dashboard stat cards (Total vehicles, In stock, Reserved, Sold
 * this month) — real counts from the `vehicles` table, same field names and
 * types as `dashboardStats` in `src/features/admin/mocks.ts`.
 */
export async function getDashboardStats(): Promise<DashboardStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const now = new Date();
    const [total, inStock, reserved, soldThisMonth] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { status: 'AVAILABLE' } }),
      prisma.vehicle.count({ where: { status: 'RESERVED' } }),
      prisma.vehicle.count({
        where: { status: 'SOLD', updatedAt: { gte: monthStart(now) } },
      }),
    ]);

    return [
      {
        label: 'Total vehicles',
        caption: 'Garage',
        icon: 'warehouse',
        value: String(total),
        note: 'Across all statuses',
      },
      {
        label: 'In stock',
        caption: 'Showroom',
        icon: 'store',
        value: String(inStock),
        note: 'Available in the showroom',
      },
      {
        label: 'Reserved',
        caption: 'Commitments',
        icon: 'handshake',
        value: String(reserved),
        note: 'Awaiting documentation / deposit',
      },
      {
        label: 'Sold this month',
        caption: 'Sales',
        icon: 'target',
        value: String(soldThisMonth),
        note: 'This calendar month',
      },
    ];
  } catch {
    return [];
  }
}

const ENQUIRY_STATUS_LABEL: Record<EnquiryStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  RESOLVED: 'Resolved',
  ARCHIVED: 'Archived',
};

const ENQUIRY_STATUS_TONE: Record<EnquiryStatus, StatusTone> = {
  NEW: 'info',
  CONTACTED: 'muted',
  RESOLVED: 'success',
  ARCHIVED: 'muted',
};

function mapEnquiryRow(enquiry: Enquiry & {
  vehicle: { year: number; make: string; model: string } | null;
}): EnquiryRow {
  return {
    initials: initials(enquiry.name),
    name: enquiry.name,
    vehicle: enquiry.vehicle
      ? `${enquiry.vehicle.year} ${enquiry.vehicle.make} ${enquiry.vehicle.model}`
      : 'General enquiry',
    timeline: relativeTime(enquiry.createdAt),
    note: enquiry.phone,
    status: ENQUIRY_STATUS_LABEL[enquiry.status],
    statusTone: ENQUIRY_STATUS_TONE[enquiry.status],
    action: enquiry.status === 'NEW' ? 'Convert' : 'Follow-up',
  };
}

/**
 * The latest enquiries for the dashboard strip — shape `EnquiryRow[]` from
 * `recentEnquiries` in `src/features/admin/mocks.ts`.
 */
export async function getRecentEnquiries(limit = 5): Promise<EnquiryRow[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const take = Math.min(Math.max(Math.trunc(limit) || 5, 1), 50);

  try {
    const rows = await prisma.enquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        vehicle: { select: { year: true, make: true, model: true } },
      },
    });
    return rows.map(mapEnquiryRow);
  } catch {
    return [];
  }
}

const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: 'Requested',
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const BOOKING_STATUS_TONE: Record<BookingStatus, StatusTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'ink',
  CANCELLED: 'muted',
};

function mapViewingRow(booking: Booking & {
  vehicle: { year: number; make: string; model: string };
}): ViewingRow {
  return {
    time: booking.date.toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    title: `Viewing: ${booking.vehicle.year} ${booking.vehicle.make} ${booking.vehicle.model}`,
    client: booking.customerName,
    staff: '',
    note: booking.notes ?? '',
    status: BOOKING_STATUS_LABEL[booking.status],
    statusTone: BOOKING_STATUS_TONE[booking.status],
    action: booking.status === 'PENDING' ? 'Confirm now' : undefined,
  };
}

/**
 * Bookings for today (Nairobi/EAT calendar day) — shape `ViewingRow[]` from
 * `todayViewings` in `src/features/admin/mocks.ts`. The `bookings` table has
 * no assigned-staff column, so `staff` is honestly empty until the schema
 * gap closes.
 */
export async function getTodayViewings(): Promise<ViewingRow[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const { start, end } = eatDayWindow(new Date());
    const rows = await prisma.booking.findMany({
      where: { date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
      include: {
        vehicle: { select: { year: true, make: true, model: true } },
      },
    });
    return rows.map(mapViewingRow);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Admin list queries — paginated enquiries and bookings (Screens E and I)
// ---------------------------------------------------------------------------

export type AdminEnquiryRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  vehicleId: string | null;
  status: EnquiryStatus;
  /** ISO string, so the row is safe to hand to a client component. */
  createdAt: string;
  vehicle: { id: string; year: number; make: string; model: string } | null;
};

export type AdminEnquiriesResult = {
  items: AdminEnquiryRow[];
  total: number;
  page: number;
  limit: number;
};

// List projection: only the columns the enquiries table and the dashboard
// strip read. The model has no updatedAt column; this mirrors the exported
// row contract.
const ENQUIRY_ROW_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  message: true,
  vehicleId: true,
  status: true,
  createdAt: true,
  vehicle: {
    select: { id: true, year: true, make: true, model: true },
  },
} satisfies Prisma.EnquirySelect;

/**
 * Paginated enquiries, newest first (DESIGN.md Section 8, Admin Screen E).
 * The `enquiries` table has no soft-delete column — AGENTS.md Section 8
 * requires soft delete for deals, payments, customers and documents, not
 * enquiries — so there is deliberately no `deletedAt` filter here. Guarded by
 * `STAFF_ROLES` and returns the honest empty page on refusal or a database
 * failure.
 */
export async function getAllEnquiries(
  page = 1,
  limit = 20,
): Promise<AdminEnquiriesResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 20, 1), 100);

  const empty = (): AdminEnquiriesResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
  });

  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return empty();

  try {
    const [rows, total] = await Promise.all([
      prisma.enquiry.findMany({
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        select: ENQUIRY_ROW_SELECT,
      }),
      prisma.enquiry.count(),
    ]);

    return {
      items: rows.map((enquiry) => ({
        id: enquiry.id,
        name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone,
        message: enquiry.message,
        vehicleId: enquiry.vehicleId,
        status: enquiry.status,
        createdAt: enquiry.createdAt.toISOString(),
        vehicle: enquiry.vehicle,
      })),
      total,
      page: safePage,
      limit: safeLimit,
    };
  } catch {
    return empty();
  }
}

export type AdminBookingRow = {
  id: string;
  userId: string | null;
  vehicleId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  /** ISO string, so the row is safe to hand to a client component. */
  date: string;
  notes: string | null;
  status: BookingStatus;
  createdAt: string;
  vehicle: { id: string; year: number; make: string; model: string };
};

export type AdminBookingsResult = {
  items: AdminBookingRow[];
  total: number;
  page: number;
  limit: number;
};

// List projection: only the columns the viewings table and the dashboard
// strip read. The `bookings` model has no updatedAt column.
const BOOKING_ROW_SELECT = {
  id: true,
  userId: true,
  vehicleId: true,
  customerName: true,
  customerEmail: true,
  customerPhone: true,
  date: true,
  notes: true,
  status: true,
  createdAt: true,
  vehicle: {
    select: { id: true, year: true, make: true, model: true },
  },
} satisfies Prisma.BookingSelect;

/**
 * Paginated bookings, most recent booking date first (DESIGN.md Section 8,
 * Admin Screen I). The `bookings` table has no soft-delete column (same
 * reasoning as enquiries above), so no `deletedAt` filter is applied. Guarded
 * by `STAFF_ROLES`; returns the honest empty page on refusal or a database
 * failure.
 */
export async function getAllBookings(
  page = 1,
  limit = 20,
): Promise<AdminBookingsResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 20, 1), 100);

  const empty = (): AdminBookingsResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
  });

  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return empty();

  try {
    const [rows, total] = await Promise.all([
      prisma.booking.findMany({
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { date: 'desc' },
        select: BOOKING_ROW_SELECT,
      }),
      prisma.booking.count(),
    ]);

    return {
      items: rows.map((booking) => ({
        id: booking.id,
        userId: booking.userId,
        vehicleId: booking.vehicleId,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        date: booking.date.toISOString(),
        notes: booking.notes,
        status: booking.status,
        createdAt: booking.createdAt.toISOString(),
        vehicle: booking.vehicle,
      })),
      total,
      page: safePage,
      limit: safeLimit,
    };
  } catch {
    return empty();
  }
}

// ---------------------------------------------------------------------------
// Dashboard, continued (Phase 6c) — shapes: RecentVehicle[], ShipmentRow[]
// ---------------------------------------------------------------------------

function mapRecentVehicle(vehicle: Vehicle): RecentVehicle {
  const mileageLabel =
    vehicle.mileage === null
      ? 'Mileage not recorded'
      : `${vehicle.mileage.toLocaleString('en-KE')} km`;

  return {
    title:
      `${vehicle.year} ${vehicle.make} ${vehicle.model}` +
      (vehicle.trim ? ` ${vehicle.trim}` : ''),
    specs: [
      fuelToDisplay(vehicle.fuelType),
      mileageLabel,
      `Added ${relativeTime(vehicle.createdAt)}`,
    ],
    price:
      vehicle.price === null
        ? 'Ask for price'
        : formatCurrency(Number(vehicle.price)),
    // The schema has no duty/clearing status column, so the mock's
    // duty-flavoured notes become an honest featured/standard label.
    note: vehicle.featured ? 'Featured listing' : 'Standard listing',
    status: statusToUi(vehicle.status),
    image: vehicle.images[0] ?? '',
    imageAlt: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
  };
}

/**
 * The most recently added vehicles for the dashboard strip — shape
 * `RecentVehicle[]` from `recentVehicles` in `src/features/admin/mocks.ts`.
 */
export async function getRecentVehicles(limit = 4): Promise<RecentVehicle[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const take = Math.min(Math.max(Math.trunc(limit) || 4, 1), 50);

  try {
    const rows = await prisma.vehicle.findMany({
      orderBy: { createdAt: 'desc' },
      take,
    });
    return rows.map(mapRecentVehicle);
  } catch {
    return [];
  }
}

function mapShipmentRow(vehicle: Vehicle): ShipmentRow {
  return {
    title:
      `${vehicle.year} ${vehicle.make} ${vehicle.model}` +
      (vehicle.trim ? ` ${vehicle.trim}` : ''),
    // No shipments table exists yet (DESIGN.md Section 7.2), so PENDING
    // vehicles carry honest placeholder stage data — the mock's vessel,
    // port and supplier values are SAMPLE content and are not reproduced.
    stage: 'Incoming stock',
    stageTone: 'info',
    detail: 'Arrival details not recorded',
    eta: 'Not recorded',
    location: 'Not recorded',
    note: 'Awaiting shipment data',
  };
}

/**
 * Incoming vehicles for the dashboard "Arriving soon" strip — shape
 * `ShipmentRow[]` from `arrivingSoon` in `src/features/admin/mocks.ts`.
 * The DB `VehicleStatus` enum has `PENDING` (incoming), no `IN_TRANSIT`, so
 * PENDING rows stand in for the shipment pipeline until that table exists.
 */
export async function getArrivingSoon(limit = 3): Promise<ShipmentRow[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const take = Math.min(Math.max(Math.trunc(limit) || 3, 1), 50);

  try {
    const rows = await prisma.vehicle.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take,
    });
    return rows.map(mapShipmentRow);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Inventory (Admin Screen C) — shapes: InventoryRow[], inventorySummary keys
// ---------------------------------------------------------------------------

export const adminInventoryFiltersSchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(['in_stock', 'reserved', 'sold', 'incoming']).optional(),
  ),
  make: z.string().trim().max(100).optional(),
  sort: z
    .enum(['date-desc', 'price-desc', 'price-asc', 'mileage-asc', 'year-desc'])
    .catch('date-desc'),
});

export type AdminInventoryFilters = z.infer<typeof adminInventoryFiltersSchema>;

/** Same field names as `inventorySummary` in `src/features/admin/mocks.ts`. */
export type AdminInventorySummary = {
  total: string;
  inStock: string;
  reserved: string;
  soldThisMonth: string;
  searchHint: string;
};

export type AdminInventoryResult = {
  items: InventoryRow[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
  summary: AdminInventorySummary;
};

const UI_STATUS_TO_DB: Record<
  NonNullable<AdminInventoryFilters['status']>,
  DbVehicleStatus
> = {
  in_stock: 'AVAILABLE',
  reserved: 'RESERVED',
  sold: 'SOLD',
  incoming: 'PENDING',
};

const DUTY_NOTE_BY_STATUS: Record<DbVehicleStatus, string> = {
  AVAILABLE: 'Listed',
  RESERVED: 'Reserved — deposit held',
  SOLD: 'Sold',
  PENDING: 'Incoming — awaiting arrival',
};

function countLabel(
  count: number,
  singular: string,
  plural: string = `${singular}s`,
): string {
  const value = count.toLocaleString('en-KE');
  return `${value} ${count === 1 ? singular : plural}`;
}

// List projection: the inventory table renders a thumbnail, so `images` is
// kept. `description`, `features` and the specification/flag columns the list
// never reads stay out of the payload.
const INVENTORY_VEHICLE_SELECT = {
  id: true,
  year: true,
  make: true,
  model: true,
  trim: true,
  fuelType: true,
  transmission: true,
  mileage: true,
  vin: true,
  price: true,
  status: true,
  createdAt: true,
  featured: true,
  images: true,
} satisfies Prisma.VehicleSelect;

type InventoryVehicle = Prisma.VehicleGetPayload<{
  select: typeof INVENTORY_VEHICLE_SELECT;
}>;

function mapInventoryRow(vehicle: InventoryVehicle): InventoryRow {
  const mileageLabel =
    vehicle.mileage === null
      ? 'Mileage not recorded'
      : `${vehicle.mileage.toLocaleString('en-KE')} km`;

  return {
    id: vehicle.id,
    title:
      `${vehicle.year} ${vehicle.make} ${vehicle.model}` +
      (vehicle.trim ? ` ${vehicle.trim}` : ''),
    specs: `${fuelToDisplay(vehicle.fuelType)} • ${transmissionToDisplay(vehicle.transmission)} • ${mileageLabel}`,
    // The schema has a VIN column but no registration number column, so the
    // mock's "[Reg: ...]" slot carries the VIN (or an honest gap label).
    reg: vehicle.vin ? `[VIN: ${vehicle.vin}]` : '[VIN not recorded]',
    price:
      vehicle.price === null
        ? 'Ask for price'
        : formatCurrency(Number(vehicle.price)),
    dutyNote: DUTY_NOTE_BY_STATUS[vehicle.status],
    status: statusToUi(vehicle.status),
    dateAdded: shortDate(vehicle.createdAt),
    addedAgo: relativeTime(vehicle.createdAt),
    featured: vehicle.featured,
    image: vehicle.images[0] ?? '',
    imageAlt: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
  };
}

/**
 * Paginated admin inventory — rows shaped exactly like `inventoryRows` in
 * `src/features/admin/mocks.ts`, plus a summary shaped like the mock's
 * `inventorySummary` and pagination metadata. `filters` follows the admin
 * inventory toolbar vocabulary (status/sort values from
 * `inventoryStatusOptions` / `inventorySortOptions`).
 */
export async function getAdminInventory(
  filters: unknown = {},
  page = 1,
  limit = 8,
): Promise<AdminInventoryResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 8, 1), 50);

  const empty = (): AdminInventoryResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
    pageCount: 1,
    summary: {
      total: '0 vehicles total',
      inStock: '0 in stock',
      reserved: '0 reserved',
      soldThisMonth: '0 sold this month',
      searchHint: '0 matches',
    },
  });

  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return empty();

  const parsed = adminInventoryFiltersSchema.safeParse(filters);
  if (!parsed.success) return empty();

  const { search, status, make, sort } = parsed.data;

  const where: Prisma.VehicleWhereInput = {};
  if (search) {
    where.OR = [
      { make: { contains: search, mode: 'insensitive' } },
      { model: { contains: search, mode: 'insensitive' } },
      { trim: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
      { vin: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (status) where.status = UI_STATUS_TO_DB[status];
  if (make) where.make = { equals: make, mode: 'insensitive' };

  const orderBy: Prisma.VehicleOrderByWithRelationInput[] = [];
  switch (sort) {
    case 'price-desc':
      orderBy.push({ price: { sort: 'desc', nulls: 'last' } });
      break;
    case 'price-asc':
      orderBy.push({ price: { sort: 'asc', nulls: 'last' } });
      break;
    case 'mileage-asc':
      orderBy.push({ mileage: { sort: 'asc', nulls: 'last' } });
      break;
    case 'year-desc':
      orderBy.push({ year: 'desc' });
      break;
    case 'date-desc':
    default:
      orderBy.push({ createdAt: 'desc' });
  }

  try {
    const now = new Date();
    const soldMonth = monthStart(now);
    // Independent reads (rows + counts): a transaction would hold a pooled
    // connection across five round-trips on a slow pooler for a consistency
    // guarantee an admin list does not need.
    const [rows, total, inStock, reserved, soldThisMonth] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        orderBy,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        select: INVENTORY_VEHICLE_SELECT,
      }),
      prisma.vehicle.count({ where }),
      prisma.vehicle.count({ where: { status: 'AVAILABLE' } }),
      prisma.vehicle.count({ where: { status: 'RESERVED' } }),
      prisma.vehicle.count({
        where: { status: 'SOLD', updatedAt: { gte: soldMonth } },
      }),
    ]);

    const pageCount = Math.max(1, Math.ceil(total / safeLimit));

    return {
      items: rows.map(mapInventoryRow),
      total,
      page: Math.min(safePage, pageCount),
      limit: safeLimit,
      pageCount,
      summary: {
        total: `${countLabel(total, 'vehicle')} total`,
        inStock: `${inStock.toLocaleString('en-KE')} in stock`,
        reserved: `${reserved.toLocaleString('en-KE')} reserved`,
        soldThisMonth: `${soldThisMonth.toLocaleString('en-KE')} sold this month`,
        searchHint: countLabel(total, 'match', 'matches'),
      },
    };
  } catch {
    return empty();
  }
}

// ---------------------------------------------------------------------------
// Picker search (Phase B3)
// ---------------------------------------------------------------------------

const vehicleSearchQuerySchema = z.string().trim().min(1).max(200);

/**
 * Lightweight vehicle picker search for admin forms — `{ id, label }[]`
 * where the label is "Year Make Model". Matches make, model or trim
 * (insensitive) and a 4-digit query also matches the year, newest first,
 * capped at 10. Staff-checked; degrades to `[]`.
 */
export async function searchVehicles(
  query: string,
): Promise<{ id: string; label: string }[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const parsed = vehicleSearchQuerySchema.safeParse(query);
  if (!parsed.success) return [];

  const isYear = /^\d{4}$/.test(parsed.data);

  try {
    const rows = await prisma.vehicle.findMany({
      where: {
        OR: [
          { make: { contains: parsed.data, mode: 'insensitive' } },
          { model: { contains: parsed.data, mode: 'insensitive' } },
          { trim: { contains: parsed.data, mode: 'insensitive' } },
          ...(isYear ? [{ year: Number(parsed.data) }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, year: true, make: true, model: true },
    });

    return rows.map((vehicle) => ({
      id: vehicle.id,
      label: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Payments (Phase 4) — Admin Screen K
// ---------------------------------------------------------------------------

export type AdminPaymentRow = {
  id: string;
  dealId: string;
  /** Decimal serialized to a number for the server/client boundary. */
  amount: number;
  method: string;
  /** DESIGN.md Section 7 status; approvePayment moves it to CONFIRMED. */
  status: PaymentStatus;
  reference: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  deal: {
    id: string;
    reference: string | null;
    stage: DealStage;
  };
};

export type AdminPaymentsResult = {
  items: AdminPaymentRow[];
  total: number;
  page: number;
  limit: number;
};

// List projection: only the columns the payments table reads. `deletedAt` is
// filtered in `where` and never returned; the deal relation is trimmed to the
// reference/stage the row renders.
const PAYMENT_ROW_SELECT = {
  id: true,
  dealId: true,
  amount: true,
  method: true,
  status: true,
  reference: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  deal: { select: { id: true, reference: true, stage: true } },
} satisfies Prisma.PaymentSelect;

/**
 * Paginated payments ledger, newest first. Rows are soft-deleted payments
 * excluded, and `amount` / timestamps are serialized (Decimal → number,
 * Date → ISO string) so the result is safe to hand to a client component.
 *
 * Guarded by `FINANCE_ROLES`, not `STAFF_ROLES`: payments are finance data and
 * `STAFF_ROLES` includes `sales` (DESIGN.md Section 7.4; AGENTS.md Section 8).
 * Returns the honest empty page when the caller is not finance staff or the
 * `payments` table is not reachable (it is not applied to the live database
 * yet, docs/DATABASE.md).
 */
export async function getPayments(
  page = 1,
  limit = 20,
): Promise<AdminPaymentsResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 20, 1), 100);

  const empty = (): AdminPaymentsResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
  });

  const staff = await checkStaff(FINANCE_ROLES);
  if (!staff.ok) return empty();

  try {
    const where: Prisma.PaymentWhereInput = { deletedAt: null };
    const [rows, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        select: PAYMENT_ROW_SELECT,
      }),
      prisma.payment.count({ where }),
    ]);

    return {
      items: rows.map((payment) => ({
        id: payment.id,
        dealId: payment.dealId,
        amount: Number(payment.amount),
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        note: payment.note,
        createdAt: payment.createdAt.toISOString(),
        updatedAt: payment.updatedAt.toISOString(),
        deal: payment.deal,
      })),
      total,
      page: safePage,
      limit: safeLimit,
    };
  } catch {
    return empty();
  }
}

// Single-row business settings (DESIGN.md Admin Screen F; prisma/schema.prisma
// model Settings). `updatedAt` is serialized because the settings form is a
// client component (same convention as AdminPaymentRow). Contact values may
// still be the bracketed placeholders from src/config/site.ts until the owner
// supplies real details (AGENTS.md Section 2).
export type BusinessSettings = Omit<Settings, 'createdAt' | 'updatedAt'> & {
  updatedAt: string;
};

/**
 * Returns the single settings row. `saveSettings` is owner/manager-only, but
 * reads match the screen guard (`/staff/settings` requires finance staff), so
 * `FINANCE_ROLES` is accepted here. A missing row, an unauthorized caller and
 * a database failure all degrade to `null` rather than throwing; callers
 * render the not-configured state.
 */
export async function getSettings(): Promise<BusinessSettings | null> {
  const staff = await checkStaff(FINANCE_ROLES);
  if (!staff.ok) return null;

  try {
    const row = await prisma.settings.findFirst();

    if (!row) return null;

    return {
      id: row.id,
      businessName: row.businessName,
      phone: row.phone,
      whatsapp: row.whatsapp,
      email: row.email,
      address: row.address,
      city: row.city,
      country: row.country,
      currency: row.currency,
      timezone: row.timezone,
      dateFormat: row.dateFormat,
      notifyEnquiries: row.notifyEnquiries,
      notifyBookings: row.notifyBookings,
      notifyReservations: row.notifyReservations,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return null;
  }
}
