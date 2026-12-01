import { prisma } from '@/lib/prisma';
import { formatCurrency } from '@/lib/format';
import {
  fuelToDisplay,
  statusToUi,
  transmissionToDisplay,
  type VehicleStatusUi,
} from '@/lib/vehicles';

// Admin dashboard queries (Phase 3c). Every function degrades to an honest
// zero/empty state when the database is unreachable — no invented numbers.

export type StatusTone = 'success' | 'warning' | 'info' | 'ink' | 'muted';

export type DashboardStatData = {
  label: string;
  caption: string;
  icon: 'warehouse' | 'store' | 'handshake' | 'target';
  value: string;
  note: string;
  trend?: string;
};

export type RecentVehicleData = {
  title: string;
  specs: string[];
  price: string;
  note: string;
  status: VehicleStatusUi;
  image: string;
  imageAlt: string;
};

export type RecentEnquiryData = {
  initials: string;
  name: string;
  vehicle: string;
  timeline: string;
  note: string;
  status: string;
  statusTone: StatusTone;
  action: string;
};

export type ViewingData = {
  time: string;
  title: string;
  client: string;
  staff: string;
  note: string;
  status: string;
  statusTone: StatusTone;
  action?: string;
  badge?: string;
};

export type ShipmentData = {
  title: string;
  stage: string;
  stageTone: StatusTone;
  detail: string;
  eta: string;
  location: string;
  note: string;
};

function relativeTime(iso: Date): string {
  const ms = Date.now() - iso.getTime();
  const minutes = Math.max(1, Math.round(ms / 60000));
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

export async function getDashboardStats(): Promise<DashboardStatData[]> {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const [total, inStock, reserved, soldThisMonth] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { status: 'AVAILABLE' } }),
      prisma.vehicle.count({ where: { status: 'RESERVED' } }),
      prisma.vehicle.count({
        where: { status: 'SOLD', updatedAt: { gte: monthStart } },
      }),
    ]);
    return [
      { label: 'Total vehicles', caption: 'Garage', icon: 'warehouse', value: String(total), note: 'Across all statuses' },
      { label: 'In stock', caption: 'Showroom', icon: 'store', value: String(inStock), note: 'Available in the showroom' },
      { label: 'Reserved', caption: 'Commitments', icon: 'handshake', value: String(reserved), note: 'Awaiting documentation / deposit' },
      { label: 'Sold this month', caption: 'Sales', icon: 'target', value: String(soldThisMonth), note: 'This calendar month' },
    ];
  } catch (error) {
    console.error("[dashboard] query failed", error);
    return [
      { label: 'Total vehicles', caption: 'Garage', icon: 'warehouse', value: '0', note: 'Data unavailable' },
      { label: 'In stock', caption: 'Showroom', icon: 'store', value: '0', note: 'Data unavailable' },
      { label: 'Reserved', caption: 'Commitments', icon: 'handshake', value: '0', note: 'Data unavailable' },
      { label: 'Sold this month', caption: 'Sales', icon: 'target', value: '0', note: 'Data unavailable' },
    ];
  }
}

export async function getRecentVehicles(limit = 4): Promise<RecentVehicleData[]> {
  try {
    const rows = await prisma.vehicle.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((v) => ({
      title: `${v.year} ${v.make} ${v.model}`,
      specs: [
        fuelToDisplay(v.fuelType),
        v.mileage !== null ? `${v.mileage.toLocaleString('en-KE')} km` : 'Mileage not recorded',
        `Added ${relativeTime(v.createdAt)}`,
      ],
      price: v.price === null ? 'Ask for price' : formatCurrency(Number(v.price)),
      note: v.featured ? 'Featured listing' : 'Standard listing',
      status: statusToUi(v.status),
      image: v.images[0] ?? '',
      imageAlt: `${v.year} ${v.make} ${v.model}`,
    }));
  } catch (error) {
    console.error("[dashboard] query failed", error);
    return [];
  }
}

export async function getRecentEnquiries(limit = 5): Promise<RecentEnquiryData[]> {
  try {
    const rows = await prisma.enquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { vehicle: { select: { year: true, make: true, model: true } } },
    });
    return rows.map((e) => ({
      initials: initials(e.name),
      name: e.name,
      vehicle: e.vehicle
        ? `${e.vehicle.year} ${e.vehicle.make} ${e.vehicle.model}`
        : 'General enquiry',
      timeline: relativeTime(e.createdAt),
      note: e.phone,
      status:
        e.status === 'NEW'
          ? 'New'
          : e.status === 'CONTACTED'
            ? 'Contacted'
            : e.status === 'RESOLVED'
              ? 'Resolved'
              : 'Archived',
      statusTone:
        e.status === 'NEW' ? 'info' : e.status === 'CONTACTED' ? 'muted' : 'success',
      action: 'Follow-up',
    }));
  } catch (error) {
    console.error("[dashboard] query failed", error);
    return [];
  }
}

export async function getTodayViewings(): Promise<ViewingData[]> {
  try {
    // Nairobi (EAT) day window - the server may run on UTC (Vercel).
    const nairobiDay = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Nairobi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const start = new Date(nairobiDay + "T00:00:00.000+03:00");
    const end = new Date(nairobiDay + "T23:59:59.999+03:00");
    const rows = await prisma.booking.findMany({
      where: { date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
      include: { vehicle: { select: { year: true, make: true, model: true } } },
    });
    return rows.map((b) => ({
      time: b.date.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
      title: `Viewing: ${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`,
      client: b.customerName,
      staff: '',
      note: b.notes ?? '',
      status: b.status === 'CONFIRMED' ? 'Confirmed' : b.status === 'COMPLETED' ? 'Completed' : b.status === 'CANCELLED' ? 'Cancelled' : 'Requested',
      statusTone: b.status === 'CONFIRMED' ? 'success' : b.status === 'COMPLETED' ? 'ink' : b.status === 'CANCELLED' ? 'muted' : 'warning',
      action: b.status === 'PENDING' ? 'Confirm now' : undefined,
    }));
  } catch (error) {
    console.error("[dashboard] query failed", error);
    return [];
  }
}

export async function getArrivingSoon(limit = 3): Promise<ShipmentData[]> {
  try {
    const rows = await prisma.vehicle.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((v) => ({
      title: `${v.year} ${v.make} ${v.model}${v.trim ? ` ${v.trim}` : ''}`,
      stage: 'Incoming stock',
      stageTone: 'info',
      detail: 'Arrival details not recorded',
      eta: 'Not recorded',
      location: 'Not recorded',
      note: 'Awaiting shipment data',
    }));
  } catch (error) {
    console.error("[dashboard] query failed", error);
    return [];
  }
}

export function dashboardDateLabel(): string {
  return new Date().toLocaleDateString('en-KE', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}
