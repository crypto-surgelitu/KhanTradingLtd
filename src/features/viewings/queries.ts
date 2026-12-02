import 'server-only';

import { z } from 'zod';
import type { BookingStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import type { ViewingEvent } from '@/features/admin/mocks';

// Phase 8a — admin viewings queries (DESIGN.md Section 8, Admin Screen I).
// There is no `Viewing` model: the admin viewings calendar reads the
// `Bookings` table (verified against prisma/schema.prisma). Return shapes
// mirror `viewingsEvents` and `viewingsStats` in
// `src/features/admin/mocks.ts` EXACTLY (same field names, same types) so the
// frontend can swap the mock imports without touching a component. The mock's
// client names, staff initials and vehicle titles are SAMPLE design content
// and are never reproduced — every value below comes from live booking rows.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check) and degrades to
// an honest empty/zero state for non-staff callers or a database failure.

export type ViewingsStat = {
  label: string;
  value: string;
};

const dateRangeSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
});

const EAT_DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const EAT_DAY_INDEX: Record<string, (typeof EAT_DAY_KEYS)[number]> = {
  Sun: 'sun',
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
};

// Bookings are made in Nairobi time and the server may run on UTC (Vercel),
// so every calendar derivation below uses the Africa/Nairobi zone.
function eatDayKey(date: Date): string {
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Nairobi',
    weekday: 'short',
  }).format(date);
  return EAT_DAY_INDEX[short] ?? 'mon';
}

function eatHour(date: Date): string {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    hour12: false,
  }).format(date);
  return `${hour}:00`;
}

function eatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

const VIEWING_STATUS: Record<
  BookingStatus,
  { label: string; tone: ViewingEvent['statusTone'] }
> = {
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  PENDING: { label: 'Requested', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'muted' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
};

/**
 * Bookings inside a date range, mapped to the calendar grid shape
 * (`ViewingEvent[]` from `viewingsEvents` in the admin mocks). `day` is the
 * EAT weekday key (mon..sun), `hour` the EAT hour slot ("09:00" style, like
 * the mock's `viewingsHours`), `time` the EAT clock time, and `status` /
 * `statusTone` follow the booking status.
 */
export async function getViewingsAgenda(
  startDate: unknown,
  endDate: unknown,
): Promise<ViewingEvent[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const parsed = dateRangeSchema.safeParse({ startDate, endDate });
  if (!parsed.success || parsed.data.endDate < parsed.data.startDate) {
    return [];
  }

  try {
    const rows = await prisma.booking.findMany({
      where: {
        date: { gte: parsed.data.startDate, lte: parsed.data.endDate },
      },
      orderBy: { date: 'asc' },
      include: {
        vehicle: { select: { year: true, make: true, model: true } },
      },
    });

    return rows.map((booking) => ({
      id: booking.id,
      day: eatDayKey(booking.date),
      hour: eatHour(booking.date),
      time: eatTime(booking.date),
      status: VIEWING_STATUS[booking.status].label,
      statusTone: VIEWING_STATUS[booking.status].tone,
      vehicle: `${booking.vehicle.year} ${booking.vehicle.make} ${booking.vehicle.model}`,
      client: booking.customerName,
      avatar: initials(booking.customerName),
    }));
  } catch {
    return [];
  }
}

/** Nairobi (EAT) day window — used to detect a "today" range honestly. */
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

/**
 * The viewings summary strip — the `viewingsStats` shape from the admin
 * mocks (four `{ label, value }` cards) with real counts over the range:
 * total bookings, confirmed, pending and the completion rate. The first card
 * keeps the mock's "Today's Bookings:" label only when the range really is
 * today (EAT); otherwise it reads "Bookings:" so the figure never lies.
 * Honest zeros when the range has no bookings.
 */
export async function getViewingsStats(
  startDate: unknown,
  endDate: unknown,
): Promise<ViewingsStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const parsed = dateRangeSchema.safeParse({ startDate, endDate });
  if (!parsed.success || parsed.data.endDate < parsed.data.startDate) {
    return [];
  }

  const todayWindow = eatDayWindow(new Date());
  const isToday =
    parsed.data.startDate.getTime() === todayWindow.start.getTime() &&
    parsed.data.endDate.getTime() === todayWindow.end.getTime();

  try {
    const rows = await prisma.booking.findMany({
      where: {
        date: { gte: parsed.data.startDate, lte: parsed.data.endDate },
      },
      select: { status: true },
    });

    const total = rows.length;
    const confirmed = rows.filter((row) => row.status === 'CONFIRMED').length;
    const pending = rows.filter((row) => row.status === 'PENDING').length;
    const completed = rows.filter((row) => row.status === 'COMPLETED').length;

    return [
      {
        label: isToday ? "Today's Bookings:" : 'Bookings:',
        value: String(total),
      },
      { label: 'Confirmed:', value: String(confirmed) },
      { label: 'Pending Approval:', value: String(pending) },
      {
        label: 'Completion Rate:',
        value: total === 0 ? '0%' : `${Math.round((completed / total) * 100)}%`,
      },
    ];
  } catch {
    return [
      { label: 'Bookings:', value: '0' },
      { label: 'Confirmed:', value: '0' },
      { label: 'Pending Approval:', value: '0' },
      { label: 'Completion Rate:', value: '0%' },
    ];
  }
}
