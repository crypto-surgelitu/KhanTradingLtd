import 'server-only';

import type { DealStage, Prisma, VehicleStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { formatCurrency } from '@/lib/format';
import type {
  DealCard,
  DealColumn,
  DealsStatCard,
  DealStageStep,
} from '@/features/admin/mocks';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { recordId } from '@/server/validation';

// Phase 7b — real deals pipeline queries (DESIGN.md Section 8, Admin Screen G).
// Return shapes mirror `dealsBoard` and `dealsStatCards` in
// `src/features/admin/mocks.ts` EXACTLY (same field names, same types) so the
// frontend can swap the mock imports for these functions without touching a
// component. The mock's client names, references and KSh figures are SAMPLE
// design content and are never reproduced — every value below comes from the
// live `deals` table.
//
// Every function validates its own caller with checkStaff (AGENTS.md
// Section 8: the admin layout guard is never the only check). If the
// customers/deals migration has not been applied yet (docs/TASKS.md) or the
// database is unreachable, the Prisma calls fail into the honest empty board
// / zero stats below — never a crash, never invented data.

// The seven local-stock pipeline stages from DESIGN.md Section 7.1, with the
// same column ids and titles the mock board uses. Stage names are editable in
// Admin Settings per the design; this list is the mock contract until that
// settings feature lands.
const DEAL_STAGES: readonly { id: string; title: string; stage: DealStage }[] = [
  { id: 'enquiry-received', title: 'Enquiry Received', stage: 'ENQUIRY_RECEIVED' },
  { id: 'vehicle-reserved', title: 'Vehicle Reserved', stage: 'VEHICLE_RESERVED' },
  { id: 'documents-submitted', title: 'Documents Submitted', stage: 'DOCUMENTS_SUBMITTED' },
  { id: 'payment-financing', title: 'Payment / Financing', stage: 'PAYMENT_FINANCING' },
  { id: 'ownership-insurance', title: 'Ownership & Insurance', stage: 'OWNERSHIP_INSURANCE' },
  { id: 'final-inspection', title: 'Final Inspection', stage: 'FINAL_INSPECTION' },
  { id: 'completed', title: 'Completed', stage: 'COMPLETED' },
];

const DEAL_INCLUDE = {
  customer: { select: { id: true, name: true } },
  vehicle: { select: { year: true, make: true, model: true, trim: true, images: true } },
} as const;

type DealWithRelations = Prisma.DealGetPayload<{ include: typeof DEAL_INCLUDE }>;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function daysSince(iso: Date): number {
  return Math.max(1, Math.round((Date.now() - iso.getTime()) / 86400000));
}

function money(value: Prisma.Decimal | null | undefined): string {
  return value === null || value === undefined ? 'KSh 0' : formatCurrency(Number(value));
}

function mapDealCard(deal: DealWithRelations): DealCard {
  const title =
    `${deal.vehicle.year} ${deal.vehicle.make} ${deal.vehicle.model}` +
    (deal.vehicle.trim ? ` ${deal.vehicle.trim}` : '');

  return {
    id: deal.id,
    ref: `Ref #${deal.reference ?? deal.id}`,
    ...(deal.type === 'IMPORT' ? { chip: 'Import order', chipTone: 'info' as const } : {}),
    title,
    client: `Client: ${deal.customer?.name ?? '—'}`,
    price:
      deal.agreedPrice === null
        ? 'Ask for price'
        : formatCurrency(Number(deal.agreedPrice)),
    // No stage-change log exists yet, so the honest elapsed-time figure is
    // days in the pipeline (createdAt), not days in the current stage.
    stageNote: `${daysSince(deal.createdAt)}d in pipeline`,
    meta1:
      Number(deal.depositPaid) > 0
        ? `Deposit ${formatCurrency(Number(deal.depositPaid))}`
        : 'No deposit yet',
    meta2:
      Number(deal.balanceDue) > 0
        ? `Balance ${formatCurrency(Number(deal.balanceDue))}`
        : 'Fully settled',
    avatar: deal.customer ? initials(deal.customer.name) : '—',
    image: deal.vehicle.images[0] ?? '',
    imageAlt: title,
  };
}

function emptyBoard(): DealColumn[] {
  return DEAL_STAGES.map((column) => ({
    id: column.id,
    title: column.title,
    count: '0',
    portfolioValue: 'KSh 0',
    cards: [],
  }));
}

/**
 * The deals board grouped by stage — shape `DealColumn[]` from `dealsBoard`
 * in `src/features/admin/mocks.ts`. Real `deals` rows grouped on `stage` in
 * the DESIGN.md Section 7.1 order.
 */
export async function getDealsPipeline(): Promise<DealColumn[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const deals = await prisma.deal.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: DEAL_INCLUDE,
    });

    const cardsByStage = new Map<DealStage, DealCard[]>(
      DEAL_STAGES.map(({ stage }) => [stage, []]),
    );
    const totalByStage = new Map<DealStage, number>(
      DEAL_STAGES.map(({ stage }) => [stage, 0]),
    );

    for (const deal of deals) {
      cardsByStage.get(deal.stage)?.push(mapDealCard(deal));
      totalByStage.set(
        deal.stage,
        (totalByStage.get(deal.stage) ?? 0) + Number(deal.agreedPrice ?? 0),
      );
    }

    return DEAL_STAGES.map(({ id, title, stage }) => {
      const cards = cardsByStage.get(stage) ?? [];
      const total = totalByStage.get(stage) ?? 0;
      return {
        id,
        title,
        count: String(cards.length),
        portfolioValue: total === 0 ? 'KSh 0' : formatCurrency(total),
        cards,
      };
    });
  } catch {
    return emptyBoard();
  }
}

// Honest zeros used when the database (or the deals table, pre-migration) is
// unavailable. The mock's "24 open deals", "+3 vs last mo" etc. are SAMPLE
// design content.
const ZERO_DEALS_STATS: DealsStatCard[] = [
  {
    icon: 'layers',
    primary: { label: 'Open Deals', value: '0', note: 'deals' },
    secondary: { label: 'Portfolio Volume', value: 'KSh 0' },
  },
  {
    icon: 'assignment_late',
    primary: { label: 'Awaiting Documents', value: '0' },
    secondary: { label: 'KRA / NTSA Logbooks', value: 'No records' },
  },
  {
    icon: 'wallet',
    primary: { label: 'Awaiting Payment', value: '0', note: 'deals' },
    secondary: { label: 'Pending Settlement', value: 'KSh 0' },
  },
  {
    icon: 'task',
    primary: { label: 'Completed this Month', value: '0' },
    secondary: { label: 'Handover Satisfaction', value: 'No records' },
  },
];

/**
 * The pipeline summary strip — shape `DealsStatCard[]` from
 * `dealsStatCards` in `src/features/admin/mocks.ts`. Real counts and KES sums
 * from the `deals` table: open deals = every stage except COMPLETED; awaiting
 * documents / payment = the DESIGN.md Section 7.1 stages of those names.
 */
export async function getDealsStats(): Promise<DealsStatCard[]> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return [];

  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [open, openVolume, awaitingDocs, awaitingPayment, pendingSettlement, completed] =
      await Promise.all([
        prisma.deal.count({
          where: { deletedAt: null, stage: { not: 'COMPLETED' } },
        }),
        prisma.deal.aggregate({
          where: { deletedAt: null, stage: { not: 'COMPLETED' } },
          _sum: { agreedPrice: true },
        }),
        prisma.deal.count({
          where: { deletedAt: null, stage: 'DOCUMENTS_SUBMITTED' },
        }),
        prisma.deal.count({
          where: { deletedAt: null, stage: 'PAYMENT_FINANCING' },
        }),
        prisma.deal.aggregate({
          where: { deletedAt: null, stage: 'PAYMENT_FINANCING' },
          _sum: { balanceDue: true },
        }),
        prisma.deal.count({
          where: {
            deletedAt: null,
            stage: 'COMPLETED',
            updatedAt: { gte: monthStart },
          },
        }),
      ]);

    return [
      {
        icon: 'layers',
        primary: { label: 'Open Deals', value: String(open), note: 'deals' },
        secondary: { label: 'Portfolio Volume', value: money(openVolume._sum.agreedPrice) },
      },
      {
        icon: 'assignment_late',
        primary: { label: 'Awaiting Documents', value: String(awaitingDocs) },
        secondary: {
          label: 'KRA / NTSA Logbooks',
          value: awaitingDocs === 0 ? 'No records' : `${awaitingDocs} in stage`,
        },
      },
      {
        icon: 'wallet',
        primary: { label: 'Awaiting Payment', value: String(awaitingPayment), note: 'deals' },
        secondary: { label: 'Pending Settlement', value: money(pendingSettlement._sum.balanceDue) },
      },
      {
        icon: 'task',
        primary: { label: 'Completed this Month', value: String(completed) },
        secondary: { label: 'Handover Satisfaction', value: 'No records' },
      },
    ];
  } catch {
    return ZERO_DEALS_STATS;
  }
}

// ---------------------------------------------------------------------------
// Deal detail (Admin Screen H, Phase 9a) — honest DealDetail contract
// ---------------------------------------------------------------------------

// The mock `dealDetail` in src/features/admin/mocks.ts is an `as const`
// literal with no named type, so the interface below mirrors its top-level
// keys field-for-field (same names, same value unions where they exist) and
// fills them with real `deals` data only. Keys with no backing column
// (payments ledger, timeline, staff roles, compliance lists) render honest
// empty/'—' values instead of the mock's SAMPLE content (AGENTS.md
// Section 2: no fabrication).
type DealDetailTone = 'ink' | 'success' | 'info' | 'champagne-dark';
type DealDetailNoteTone = 'mist' | 'success' | 'slate' | 'warning';
type DealDetailTimelineTone = 'champagne' | 'graphite' | 'success' | 'slate';

export type DealDetailMetric = {
  label: string;
  amount: string;
  tone: DealDetailTone;
  note: string;
  noteTone: DealDetailNoteTone;
};

export type DealDetailLedgerEntry = {
  description: string;
  reference: string;
  date: string;
  status: string;
  statusTone: DealDetailTone;
  amount: string;
  amountTone: 'ink' | 'success' | 'info' | 'slate' | 'champagne-dark';
};

export type DealDetailTimelineEntry = {
  title: string;
  when: string;
  note: string;
  tone: DealDetailTimelineTone;
};

export type DealDetail = {
  reference: string;
  breadcrumbTitle: string;
  status: string;
  created: string;
  advisor: { initials: string; name: string; role: string };
  metrics: DealDetailMetric[];
  stages: DealStageStep[];
  customer: {
    initials: string;
    name: string;
    role: string;
    location: string;
    badge: string;
    kraPin: string;
    kraNote: string;
    idNumber: string;
    idNote: string;
    phone: string;
    phoneHref: string;
    whatsappHref: string;
    email: string;
    previous: string;
    profileHref: string;
  };
  vehicle: {
    id: string;
    title: string;
    edition: string;
    stock: string;
    reg: string;
    mileage: string;
    engine: string;
    bay: string;
    vin: string;
    asking: string;
    discountNote: string;
    contract: string;
    status: string;
    compliance: string[];
    image: string;
    imageAlt: string;
  };
  ledger: DealDetailLedgerEntry[];
  ledgerTotals: {
    paymentsInTransit: string;
    remaining: string;
    remainingNote: string;
    auditNote: string;
  };
  timelineCount: string;
  timeline: DealDetailTimelineEntry[];
};

const DEAL_DETAIL_INCLUDE = {
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      kraPin: true,
      vip: true,
    },
  },
  vehicle: {
    select: {
      id: true,
      year: true,
      make: true,
      model: true,
      trim: true,
      mileage: true,
      vin: true,
      price: true,
      status: true,
      images: true,
    },
  },
  assignedToUser: { select: { name: true } },
} as const;

type DealDetailWithRelations = Prisma.DealGetPayload<{
  include: typeof DEAL_DETAIL_INCLUDE;
}>;

const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  AVAILABLE: 'In Stock',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  PENDING: 'Incoming',
};

function shortDate(iso: Date): string {
  return iso.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function mapDealDetail(deal: DealDetailWithRelations): DealDetail {
  const stageIndex = Math.max(
    0,
    DEAL_STAGES.findIndex(({ stage }) => stage === deal.stage),
  );
  const stageTitle = DEAL_STAGES[stageIndex].title;
  const vehicleTitle =
    `${deal.vehicle.year} ${deal.vehicle.make} ${deal.vehicle.model}` +
    (deal.vehicle.trim ? ` ${deal.vehicle.trim}` : '');
  const reference = `#${deal.reference ?? deal.id}`;
  const advisorName = deal.assignedToUser?.name?.trim();

  return {
    reference,
    breadcrumbTitle: `Deal ${reference} (${vehicleTitle})`,
    status: deal.onHold ? `${stageTitle} (On hold)` : stageTitle,
    created: `Created ${shortDate(deal.createdAt)}`,
    advisor: advisorName
      ? { initials: initials(advisorName), name: advisorName, role: 'Assigned staff' }
      : { initials: '—', name: 'Unassigned', role: '' },
    metrics: [
      {
        label: 'Agreed Deal Price',
        amount: formatCurrency(Number(deal.agreedPrice ?? 0)),
        tone: 'ink',
        note: 'Agreed price on this deal',
        noteTone: 'mist',
      },
      {
        label: 'Deposit Recorded',
        amount: formatCurrency(Number(deal.depositPaid)),
        tone: Number(deal.depositPaid) > 0 ? 'success' : 'ink',
        note:
          Number(deal.depositPaid) > 0 ? 'Deposit recorded' : 'No deposit recorded',
        noteTone: Number(deal.depositPaid) > 0 ? 'success' : 'slate',
      },
      {
        label: 'Financing',
        amount: '—',
        tone: 'info',
        note: 'Not recorded yet',
        noteTone: 'slate',
      },
      {
        label: 'Outstanding Balance',
        amount: formatCurrency(Number(deal.balanceDue)),
        tone: 'champagne-dark',
        note: 'Remaining balance',
        noteTone: 'warning',
      },
    ],
    // No stage-change log exists, so per-stage dates are honestly '—' and
    // only the current stage is marked active.
    stages: DEAL_STAGES.map(({ title }, index) => ({
      n: String(index + 1),
      label: `${index + 1}. ${title}`,
      note:
        index < stageIndex ? '—' : index === stageIndex ? 'Active Stage' : 'Pending',
      state:
        index < stageIndex ? 'done' : index === stageIndex ? 'active' : 'pending',
    })),
    customer: {
      initials: initials(deal.customer.name),
      name: deal.customer.name,
      role: '',
      location: '—',
      badge: deal.customer.vip ? 'VIP Client' : '—',
      kraPin: deal.customer.kraPin ?? '—',
      kraNote: '—',
      idNumber: '—',
      idNote: '—',
      phone: deal.customer.phone,
      phoneHref: `tel:${deal.customer.phone.replace(/[^+\d]/g, '')}`,
      whatsappHref: `https://wa.me/${deal.customer.phone.replace(/\D/g, '')}`,
      email: deal.customer.email ?? '—',
      previous: '—',
      profileHref: `/admin/customers/${deal.customer.id}`,
    },
    vehicle: {
      id: deal.vehicle.id,
      title: vehicleTitle,
      edition: deal.vehicle.trim ?? '—',
      stock: '—',
      reg: '—',
      mileage:
        deal.vehicle.mileage === null
          ? 'Not recorded'
          : `${deal.vehicle.mileage.toLocaleString('en-KE')} km`,
      engine: '—',
      bay: '—',
      vin: deal.vehicle.vin ?? '—',
      asking:
        deal.vehicle.price === null
          ? 'Ask for price'
          : formatCurrency(Number(deal.vehicle.price)),
      discountNote: '—',
      contract:
        deal.agreedPrice === null
          ? 'Ask for price'
          : formatCurrency(Number(deal.agreedPrice)),
      status: VEHICLE_STATUS_LABEL[deal.vehicle.status],
      compliance: [],
      image: deal.vehicle.images[0] ?? '',
      imageAlt: vehicleTitle,
    },
    // No payments table exists, so the ledger is honestly empty and the
    // totals come from the deal's own deposit/balance columns.
    ledger: [],
    ledgerTotals: {
      paymentsInTransit: formatCurrency(Number(deal.depositPaid)),
      remaining: formatCurrency(Number(deal.balanceDue)),
      remainingNote: 'Payable per the agreed terms',
      auditNote: '—',
    },
    // No updates table exists, so the timeline is honestly empty.
    timelineCount: '0 events logged',
    timeline: [],
  };
}

const dealIdSchema = recordId('Select a valid deal.');

/**
 * A single deal with its customer and vehicle, mapped to the `dealDetail`
 * mock shape (Admin Screen H). Returns `null` for non-staff callers, invalid
 * ids, missing/soft-deleted rows or a database failure — callers render their
 * empty state. Keys with no backing table are honestly empty, never faked.
 */
export async function getDealById(id: unknown): Promise<DealDetail | null> {
  const staff = await checkStaff(STAFF_ROLES);
  if (!staff.ok) return null;

  const parsed = dealIdSchema.safeParse(id);
  if (!parsed.success) return null;

  try {
    const deal = await prisma.deal.findFirst({
      where: { id: parsed.data, deletedAt: null },
      include: DEAL_DETAIL_INCLUDE,
    });

    return deal ? mapDealDetail(deal) : null;
  } catch {
    return null;
  }
}
