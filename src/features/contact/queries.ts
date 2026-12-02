import 'server-only';

import type { EnquiryStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  toFieldErrors,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { enquiryListParamsSchema } from './schemas';

/** Serialisable row for the admin enquiries table. Dates cross the RSC
 * boundary as ISO strings so the client never receives a Date instance. */
export interface EnquiryListRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  vehicle: { id: string; slug: string; make: string; model: string } | null;
}

export interface EnquiryListResult {
  items: EnquiryListRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/**
 * Admin read model for the enquiries inbox (DESIGN.md Section 8, Screen E).
 * Role-checked here as well as in middleware and the admin layout: every data
 * access path validates its own caller (AGENTS.md Section 8).
 */
export async function listEnquiries(
  params: unknown = {},
): Promise<ActionResult<EnquiryListResult>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = enquiryListParamsSchema.safeParse(params);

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
            { message: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  try {
    // Two independent reads: a transaction would hold a pooled connection for
    // both round-trips on a slow pooler, for a consistency guarantee an admin
    // list does not need.
    const [items, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          message: true,
          status: true,
          createdAt: true,
          vehicle: {
            select: { id: true, slug: true, make: true, model: true },
          },
        },
      }),
      prisma.enquiry.count({ where }),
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
        message: 'The enquiries list could not be loaded.',
      },
    };
  }
}

/** Counts per status for the inbox summary strip. */
export async function getEnquiryStatusCounts(): Promise<
  ActionResult<Record<EnquiryStatus, number>>
> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  try {
    const grouped = await prisma.enquiry.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const counts: Record<EnquiryStatus, number> = {
      NEW: 0,
      CONTACTED: 0,
      RESOLVED: 0,
      ARCHIVED: 0,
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
        message: 'The enquiry summary could not be loaded.',
      },
    };
  }
}
