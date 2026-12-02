import 'server-only';

import { z } from 'zod';
import type { CustomerRow } from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';

// Phase 7a — customer directory queries (DESIGN.md Section 8, Admin Screen J).
// The row shape mirrors `customerRows` in `src/features/admin/mocks.ts`
// EXACTLY (imported as `CustomerRow`), and `CustomerStat` below carries the
// same field names as the mock's `customersStats` export (an `as const`
// literal with no named type, so the interface is defined here field-for-field
// with the same value unions).
//
// SCHEMA GAP (verified against prisma/schema.prisma, the ORM view of the live
// database, 2026-12-02): there is **no `customers` table**. The live tables
// are `users`, `vehicles`, `saved_vehicles`, `bookings`, `enquiries` and
// `sell_submissions` (docs/DATABASE.md Section 2); `users` holds staff auth
// accounts, and `enquiries` holds leads — neither is the DESIGN.md Section 7
// Customer entity (contact, source, tags, purchase history). Creating the
// customers table is a schema change that needs an owner-approved migration
// (AGENTS.md Sections 1.7 and 8), which is not part of this task — so until
// that lands, these functions return the directory's honest empty shape and
// zero stats. Enquiry contacts are NOT relabelled as customers: that would
// fabricate a directory, and the mock's names, phones, KRA values and KSh
// figures are SAMPLE design content that must never be reproduced.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check) and degrades to
// an honest zero/empty state for non-staff callers.

export const customersDirectoryParamsSchema = z.object({
  search: z.string().trim().max(200).optional(),
  source: z.string().trim().max(100).optional(),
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

/**
 * Paginated customer directory — rows shaped exactly like `customerRows` in
 * `src/features/admin/mocks.ts`. Honest empty result until the `customers`
 * table exists (schema gap above); `filters` follows the admin directory
 * toolbar vocabulary (`search`, `source`, `tag`).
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

  // No customers table yet — the directory stays honestly empty until the
  // owner-approved migration lands (see the schema gap note above).
  return empty();
}

// The four directory summary cards with the same labels and icons as
// `customersStats` in the mocks; every figure is an honest zero while the
// customers table is missing (the mock's "184 clients", "+12 this mo." etc.
// are SAMPLE design content).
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
 * value unions as `customersStats` in `src/features/admin/mocks.ts`. Honest
 * zeros until the customers table exists.
 */
export async function getCustomerStats(): Promise<CustomerStat[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];
  return ZERO_CUSTOMER_STATS;
}
