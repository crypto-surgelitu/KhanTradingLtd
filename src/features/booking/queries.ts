import 'server-only';

import type { BookingStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  toFieldErrors,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { bookingListParamsSchema } from './schemas';

export interface BookingListRow {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  notes: string | null;
  status: BookingStatus;
  createdAt: string;
  vehicle: { id: string; slug: string; make: string; model: string } | null;
}

export interface BookingListResult {
  items: BookingListRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/**
 * Admin read model for the viewings calendar (DESIGN.md Screen I). The
 * calendar UI groups these rows by day; the query only filters and paginates.
 */
export async function listBookings(
  params: unknown = {},
): Promise<ActionResult<BookingListResult>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = bookingListParamsSchema.safeParse(params);

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Those filters are not valid.',
        fieldErrors: toFieldErrors(parsed.error.flatten().fieldErrors),
      },
    };
  }

  const { status, vehicleId, from, to, page, pageSize } = parsed.data;

  const where = {
    ...(status ? { status } : {}),
    ...(vehicleId ? { vehicleId } : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  try {
    // Two independent reads (see the note in contact/queries.ts).
    const [items, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        orderBy: { date: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          date: true,
          notes: true,
          status: true,
          createdAt: true,
          vehicle: {
            select: { id: true, slug: true, make: true, model: true },
          },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return {
      ok: true,
      data: {
        items: items.map((item) => ({
          ...item,
          date: item.date.toISOString(),
          createdAt: item.createdAt.toISOString(),
        })),
        total,
        page,
        pageSize,
        pageCount: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The bookings list could not be loaded.',
      },
    };
  }
}

/** Bookings in a date range, unpaginated, for the calendar grid. */
export async function getBookingCalendar(
  from: string,
  to: string,
): Promise<ActionResult<BookingListRow[]>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = bookingListParamsSchema
    .pick({ from: true, to: true })
    .required({ from: true, to: true })
    .safeParse({ from, to });

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'That date range is not valid.',
        fieldErrors: toFieldErrors(parsed.error.flatten().fieldErrors),
      },
    };
  }

  try {
    const items = await prisma.booking.findMany({
      where: {
        date: { gte: new Date(parsed.data.from), lte: new Date(parsed.data.to) },
      },
      orderBy: { date: 'asc' },
      select: {
        id: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        date: true,
        notes: true,
        status: true,
        createdAt: true,
        vehicle: {
          select: { id: true, slug: true, make: true, model: true },
        },
      },
    });

    return {
      ok: true,
      data: items.map((item) => ({
        ...item,
        date: item.date.toISOString(),
        createdAt: item.createdAt.toISOString(),
      })),
    };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The bookings calendar could not be loaded.',
      },
    };
  }
}
