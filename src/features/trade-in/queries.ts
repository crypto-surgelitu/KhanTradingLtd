import 'server-only';

import type { SellStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  toFieldErrors,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { sellListParamsSchema } from './schemas';

export interface SellSubmissionListRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number | null;
  mileage: number | null;
  status: SellStatus;
  createdAt: string;
}

export interface SellSubmissionListResult {
  items: SellSubmissionListRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/**
 * Admin read model for valuation requests (DESIGN.md Section 8, Screen E
 * "Vehicle requests" tab). Role-checked at the data layer.
 */
export async function listSellSubmissions(
  params: unknown = {},
): Promise<ActionResult<SellSubmissionListResult>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = sellListParamsSchema.safeParse(params);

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

  const { status, search, page, pageSize } = parsed.data;

  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search } },
            {
              vehicleMake: { contains: search, mode: 'insensitive' as const },
            },
            {
              vehicleModel: { contains: search, mode: 'insensitive' as const },
            },
          ],
        }
      : {}),
  };

  try {
    // Two independent reads (see the note in contact/queries.ts): no
    // transaction, to avoid holding a pooled connection for both round-trips.
    const [items, total] = await Promise.all([
      prisma.sellSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          vehicleMake: true,
          vehicleModel: true,
          vehicleYear: true,
          mileage: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.sellSubmission.count({ where }),
    ]);

    return {
      ok: true,
      data: {
        items: items.map((item) => ({
          ...item,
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
        message: 'The valuation list could not be loaded.',
      },
    };
  }
}

/** Counts per status for the valuations summary strip. */
export async function getSellStatusCounts(): Promise<
  ActionResult<Record<SellStatus, number>>
> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  try {
    const grouped = await prisma.sellSubmission.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const counts: Record<SellStatus, number> = {
      NEW: 0,
      REVIEWING: 0,
      OFFER_MADE: 0,
      ACCEPTED: 0,
      REJECTED: 0,
    };

    for (const row of grouped) {
      counts[row.status] = row._count._all;
    }

    return { ok: true, data: counts };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The valuation summary could not be loaded.',
      },
    };
  }
}
