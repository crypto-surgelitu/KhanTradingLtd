import 'server-only';

import { z } from 'zod';
import type { CustomerSource, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { formatCurrency } from '@/lib/format';
import type { CustomerRow } from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { recordId } from '@/server/validation';

// Phase 7b — real customer directory queries (DESIGN.md Section 8, Admin
// Screen J). The row shape mirrors `customerRows` in
// `src/features/admin/mocks.ts` EXACTLY (imported as `CustomerRow`), and
// `CustomerStat` below carries the same field names as the mock's
// `customersStats` export (an `as const` literal with no named type, so the
// interface is defined here field-for-field with the same value unions). The
// mock's names, phones, KRA values and KSh figures are SAMPLE design content
// and are never reproduced — every value below comes from the live
// `customers` table.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check). If the
// customers/deals migration has not been applied yet (docs/TASKS.md) or the
// database is unreachable, the Prisma calls fail into the honest empty
// directory / zero stats below — never a crash, never invented data.

export const customersDirectoryParamsSchema = z.object({
  search: z.string().trim().max(200).optional(),
  source: z
    .enum(['WEBSITE', 'SHOWROOM', 'REFERRAL', 'WHATSAPP', 'SOURCING'])
    .optional(),
  tag: z.string().trim().max(100).optional(),
});

export type CustomersDirectoryParams = z.infer<
  typeof customersDirectoryParamsSchema
>;

export type CustomersDirectoryResult = {
  items: CustomerRow[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
};

export type CustomerStatIcon = 'users' | 'handshake' | 'badge' | 'compass';

export type CustomerStat = {
  label: string;
  icon: CustomerStatIcon;
  value: string;
  annotation: string;
  annotationTone: 'success' | 'muted';
  note: string;
};

const SOURCE_ICON: Record<CustomerSource, CustomerRow['sourceIcon']> = {
  WEBSITE: 'globe',
  SHOWROOM: 'store',
  REFERRAL: 'users',
  WHATSAPP: 'message',
  SOURCING: 'plane',
};

const SOURCE_LABEL: Record<CustomerSource, string> = {
  WEBSITE: 'Website',
  SHOWROOM: 'Showroom walk-in',
  REFERRAL: 'Referral',
  WHATSAPP: 'WhatsApp concierge',
  SOURCING: 'Sourcing request',
};

const CUSTOMER_DEALS_INCLUDE = {
  deals: { where: { deletedAt: null }, select: { agreedPrice: true } },
} as const;

type CustomerWithDeals = Prisma.CustomerGetPayload<{
  include: typeof CUSTOMER_DEALS_INCLUDE;
}>;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function mapCustomerRow(customer: CustomerWithDeals): CustomerRow {
  const dealCount = customer.deals.length;
  const lifetime = customer.deals.reduce(
    (sum, deal) => sum + Number(deal.agreedPrice ?? 0),
    0,
  );

  return {
    id: customer.id,
    initials: initials(customer.name),
    name: customer.name,
    vip: customer.vip,
    email: customer.email ?? '',
    phone: customer.phone,
    sourceIcon: SOURCE_ICON[customer.source ?? 'WEBSITE'],
    source: SOURCE_LABEL[customer.source ?? 'WEBSITE'],
    // No activity-log table exists yet, so activity columns stay honest
    // placeholders rather than the mock's fabricated interactions.
    activityDate: '—',
    activity: dealCount === 0 ? 'No activity yet' : 'Deal pipeline active',
    deals:
      dealCount === 0
        ? '— None'
        : `${dealCount} Deal${dealCount === 1 ? '' : 's'}`,
    dealsNote: dealCount === 0 ? '—' : 'Active pipeline',
    value: lifetime === 0 ? '—' : formatCurrency(lifetime),
    tags: customer.tags,
  };
}

/**
 * Paginated customer directory — rows shaped exactly like `customerRows` in
 * `src/features/admin/mocks.ts`, read from the live `customers` table.
 * `filters` follows the admin directory toolbar vocabulary: `search` (name /
 * email / phone), `source` (CustomerSource enum) and `tag` (exact match on
 * the tags array).
 */
export async function getCustomersDirectory(
  filters: unknown = {},
  page = 1,
  limit = 10,
): Promise<CustomersDirectoryResult> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 10, 1), 100);

  const empty = (): CustomersDirectoryResult => ({
    items: [],
    total: 0,
    page: safePage,
    limit: safeLimit,
    pageCount: 1,
  });

  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return empty();

  const parsed = customersDirectoryParamsSchema.safeParse(filters);
  if (!parsed.success) return empty();

  const where: Prisma.CustomerWhereInput = { deletedAt: null };

  if (parsed.data.search) {
    where.OR = [
      { name: { contains: parsed.data.search, mode: 'insensitive' } },
      { email: { contains: parsed.data.search, mode: 'insensitive' } },
      { phone: { contains: parsed.data.search } },
    ];
  }
  if (parsed.data.source) {
    where.source = parsed.data.source;
  }
  if (parsed.data.tag) {
    where.tags = { has: parsed.data.tag };
  }

  try {
    const [rows, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        include: CUSTOMER_DEALS_INCLUDE,
      }),
      prisma.customer.count({ where }),
    ]);

    const pageCount = Math.max(1, Math.ceil(total / safeLimit));

    return {
      items: rows.map(mapCustomerRow),
      total,
      page: Math.min(safePage, pageCount),
      limit: safeLimit,
      pageCount,
    };
  } catch {
    return empty();
  }
}

// Honest zeros used when the database (or the customers table, pre-migration)
// is unavailable. The mock's "184 clients", "+12 this mo." etc. are SAMPLE
// design content.
const ZERO_CUSTOMER_STATS: CustomerStat[] = [
  {
    label: 'Total Clients',
    icon: 'users',
    value: '0',
    annotation: 'No records',
    annotationTone: 'muted',
    note: 'No customer records yet.',
  },
  {
    label: 'Active Deals Pipeline',
    icon: 'handshake',
    value: '0',
    annotation: 'No records',
    annotationTone: 'muted',
    note: 'No deals pipeline yet.',
  },
  {
    label: 'VIP & Repeat Buyers',
    icon: 'badge',
    value: '0',
    annotation: 'No records',
    annotationTone: 'muted',
    note: 'No purchase history yet.',
  },
  {
    label: 'Sourcing & Enquiries',
    icon: 'compass',
    value: '0',
    annotation: 'No records',
    annotationTone: 'muted',
    note: 'No sourcing requests yet.',
  },
];

/**
 * The customer directory summary strip — same four cards, field names and
 * value unions as `customersStats` in `src/features/admin/mocks.ts`, with
 * live counts: total customers, VIP customers, open deals (every stage except
 * COMPLETED) and real enquiry rows.
 */
export async function getCustomerStats(): Promise<CustomerStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const [total, vip, openDeals, enquiries] = await Promise.all([
      prisma.customer.count({ where: { deletedAt: null } }),
      prisma.customer.count({ where: { deletedAt: null, vip: true } }),
      prisma.deal.count({
        where: { deletedAt: null, stage: { not: 'COMPLETED' } },
      }),
      prisma.enquiry.count(),
    ]);

    const annotation = (count: number): string =>
      count === 0 ? 'No records' : 'Live count';
    const note = (count: number): string =>
      count === 0 ? 'No records yet.' : 'From the live database.';

    return [
      {
        label: 'Total Clients',
        icon: 'users',
        value: String(total),
        annotation: annotation(total),
        annotationTone: 'muted',
        note: note(total),
      },
      {
        label: 'Active Deals Pipeline',
        icon: 'handshake',
        value: String(openDeals),
        annotation: annotation(openDeals),
        annotationTone: 'muted',
        note: note(openDeals),
      },
      {
        label: 'VIP & Repeat Buyers',
        icon: 'badge',
        value: String(vip),
        annotation: annotation(vip),
        annotationTone: 'muted',
        note: note(vip),
      },
      {
        label: 'Sourcing & Enquiries',
        icon: 'compass',
        value: String(enquiries),
        annotation: annotation(enquiries),
        annotationTone: 'muted',
        note: note(enquiries),
      },
    ];
  } catch {
    return ZERO_CUSTOMER_STATS;
  }
}

// ---------------------------------------------------------------------------
// Customer detail (Admin Screen J, Phase 9a)
// ---------------------------------------------------------------------------

// There is no `customerDetail` mock type — `mocks.ts` has `customerDetail*`
// const literals for the SAMPLE profile screen but no named shape for a real
// record. `CustomerDetail` is therefore defined locally from the actual
// `Customer` model fields plus its deals relation (DESIGN.md Section 7).
// Nothing below is fabricated: every field comes from the live row, and
// values the schema cannot hold are omitted rather than invented.

export type CustomerDetailDeal = {
  id: string;
  reference: string;
  vehicle: string;
  stage: string;
  agreedPrice: string;
};

export type CustomerDetail = {
  id: string;
  name: string;
  email: string;
  phone: string;
  kraPin: string;
  vip: boolean;
  source: string;
  tags: string[];
  notificationPrefs: string[];
  createdAt: string;
  dealCount: number;
  lifetimeValue: string;
  deals: CustomerDetailDeal[];
};

const customerIdSchema = recordId('Select a valid customer.');

/**
 * A single customer with their deal list, built from the `Customer` model
 * (Admin Screen J detail). Returns `null` for non-staff callers, invalid
 * ids, missing/soft-deleted rows or a database failure — callers render
 * their empty state. Personal data leaves the server only after the staff
 * check passes (Kenya DPA 2019, AGENTS.md Section 8).
 */
export async function getCustomerById(
  id: unknown,
): Promise<CustomerDetail | null> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return null;

  const parsed = customerIdSchema.safeParse(id);
  if (!parsed.success) return null;

  try {
    const customer = await prisma.customer.findFirst({
      where: { id: parsed.data, deletedAt: null },
      include: {
        deals: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            reference: true,
            stage: true,
            agreedPrice: true,
            vehicle: { select: { year: true, make: true, model: true } },
          },
        },
      },
    });

    if (!customer) return null;

    const lifetime = customer.deals.reduce(
      (sum, deal) => sum + Number(deal.agreedPrice ?? 0),
      0,
    );

    return {
      id: customer.id,
      name: customer.name,
      email: customer.email ?? '',
      phone: customer.phone,
      kraPin: customer.kraPin ?? '',
      vip: customer.vip,
      source: SOURCE_LABEL[customer.source ?? 'WEBSITE'],
      tags: customer.tags,
      notificationPrefs: customer.notificationPrefs,
      createdAt: customer.createdAt.toISOString(),
      dealCount: customer.deals.length,
      lifetimeValue: lifetime === 0 ? 'KSh 0' : formatCurrency(lifetime),
      deals: customer.deals.map((deal) => ({
        id: deal.id,
        reference: deal.reference ?? deal.id,
        vehicle: `${deal.vehicle.year} ${deal.vehicle.make} ${deal.vehicle.model}`,
        stage: deal.stage,
        agreedPrice:
          deal.agreedPrice === null
            ? 'Ask for price'
            : formatCurrency(Number(deal.agreedPrice)),
      })),
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Picker search (Phase B3)
// ---------------------------------------------------------------------------

const customerSearchQuerySchema = z.string().trim().min(1).max(200);

/**
 * Lightweight customer picker search for admin forms — `{ id, label }[]`
 * where the label is "Name · Phone". Matches name, email or phone
 * (insensitive), newest first, capped at 10. Staff-checked; degrades to `[]`.
 */
export async function searchCustomers(
  query: string,
): Promise<{ id: string; label: string }[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  const parsed = customerSearchQuerySchema.safeParse(query);
  if (!parsed.success) return [];

  try {
    const rows = await prisma.customer.findMany({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: parsed.data, mode: 'insensitive' } },
          { email: { contains: parsed.data, mode: 'insensitive' } },
          { phone: { contains: parsed.data } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, name: true, phone: true },
    });

    return rows.map((customer) => ({
      id: customer.id,
      label: `${customer.name} · ${customer.phone}`,
    }));
  } catch {
    return [];
  }
}
