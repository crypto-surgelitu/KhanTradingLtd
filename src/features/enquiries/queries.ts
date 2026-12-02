import 'server-only';

import { z } from 'zod';
import type { EnquiryStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import type { EnquiryRow } from '@/features/admin/mocks';

// Phase 9a — admin enquiries list (DESIGN.md Section 8, Admin Screen E).
// Row shape mirrors `recentEnquiries` in `src/features/admin/mocks.ts`
// EXACTLY (imported as `EnquiryRow`), read from the live `enquiries` table.
// The mock's names and phone numbers are SAMPLE design content and are never
// reproduced.
//
// STRUCTURE NOTE: the enquiry domain already has its write actions and admin
// inbox query in `src/features/contact/` (Phase 4a — `listEnquiries`,
// `submitEnquiry`). This file exists at the owner's Phase 9a instruction as
// the EnquiryRow-shaped list contract; consolidating the two enquiry data
// layers into one folder is a Section 19 proposal for the owner.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check) and degrades to
// an honest empty state for non-staff callers or a database failure.

export const enquiriesListParamsSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'RESOLVED', 'ARCHIVED']).optional(),
  search: z.string().trim().max(200).optional(),
});

export type EnquiriesListParams = z.infer<typeof enquiriesListParamsSchema>;

export type EnquiriesListResult = {
  items: EnquiryRow[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
};

const ENQUIRY_STATUS_LABEL: Record<EnquiryStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  RESOLVED: 'Resolved',
  ARCHIVED: 'Archived',
};

const ENQUIRY_STATUS_TONE: Record<EnquiryStatus, EnquiryRow['statusTone']> = {
  NEW: 'info',
  CONTACTED: 'muted',
  RESOLVED: 'success',
  ARCHIVED: 'muted',
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function relativeTime(iso: Date): string {
  const minutes = Math.max(1, Math.round((Date.now() - iso.getTime()) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * Paginated admin enquiries list — items shaped exactly like `EnquiryRow`
 * from the admin mocks. `filters`: optional `status` (EnquiryStatus enum) and
 * `search` (name / email / phone / message, insensitive).
 */
export async function getEnquiriesList(
  filters: unknown = {},
  page = 1,
  limit = 10,
): Promise<EnquiriesListResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 10, 1), 100);

  const empty = (): EnquiriesListResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
    pageCount: 1,
  });

  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return empty();

  const parsed = enquiriesListParamsSchema.safeParse(filters);
  if (!parsed.success) return empty();

  const where: Prisma.EnquiryWhereInput = {};
  if (parsed.data.status) {
    where.status = parsed.data.status;
  }
  if (parsed.data.search) {
    where.OR = [
      { name: { contains: parsed.data.search, mode: 'insensitive' } },
      { email: { contains: parsed.data.search, mode: 'insensitive' } },
      { phone: { contains: parsed.data.search } },
      { message: { contains: parsed.data.search, mode: 'insensitive' } },
    ];
  }

  try {
    const [rows, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        include: {
          vehicle: { select: { year: true, make: true, model: true } },
        },
      }),
      prisma.enquiry.count({ where }),
    ]);

    const pageCount = Math.max(1, Math.ceil(total / safeLimit));

    return {
      items: rows.map((enquiry) => ({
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
      })),
      total,
      page: Math.min(safePage, pageCount),
      limit: safeLimit,
      pageCount,
    };
  } catch {
    return empty();
  }
}
