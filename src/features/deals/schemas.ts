import { z } from 'zod';
import { recordId } from '@/server/validation';

// Contract for the admin deals write actions -> `deals`
// (prisma/schema.prisma). Fields are limited to columns that actually exist;
// the gaps (a stage-change note has no column yet, no audit log, no
// notification queue) are recorded in docs/TASKS.md rather than invented as
// columns here (AGENTS.md Section 2.1).

export const DEAL_TYPES = ['LOCAL_STOCK', 'IMPORT'] as const;

export const DEAL_STAGES = [
  'ENQUIRY_RECEIVED',
  'VEHICLE_RESERVED',
  'DOCUMENTS_SUBMITTED',
  'PAYMENT_FINANCING',
  'OWNERSHIP_INSURANCE',
  'FINAL_INSPECTION',
  'COMPLETED',
] as const;

export type DealStageValue = (typeof DEAL_STAGES)[number];

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

// Money columns are numeric(14,2) in the database (never floats,
// AGENTS.md Section 8). Accept numbers or stringified numbers — thousands
// separators are stripped the way the shipped public forms do, so "7,850,000"
// validates instead of surfacing Zod's raw "Expected number, received nan".
const optionalMoney = (message: string) =>
  z.preprocess(
    (value) => {
      if (typeof value !== 'string') return value;
      const cleaned = value.replace(/[,\s]/g, '');
      return cleaned === '' ? undefined : cleaned;
    },
    z.coerce
      .number({ invalid_type_error: message })
      .finite(message)
      .nonnegative(message)
      .max(999_999_999_999, message)
      .optional(),
  );

const dealReferenceSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters for the reference.')
    .max(60, 'Please use 60 characters or fewer for the reference.')
    .optional(),
);

export const createDealSchema = z
  .object({
    customerId: recordId('Select a customer.'),
    vehicleId: recordId('Select a vehicle.'),
    type: z.enum(DEAL_TYPES).default('LOCAL_STOCK'),
    stage: z.enum(DEAL_STAGES).default('ENQUIRY_RECEIVED'),
    reference: dealReferenceSchema,
    assignedToUserId: recordId('Select a valid staff member.').optional(),
    agreedPrice: optionalMoney('Enter a valid price (0 or more).'),
    depositPaid: optionalMoney('Enter a valid deposit (0 or more).'),
    balanceDue: optionalMoney('Enter a valid balance (0 or more).'),
    onHold: z.boolean().default(false),
  })
  .strict();

export const moveDealStageSchema = z
  .object({
    id: recordId('Select a valid deal.'),
    stage: z.enum(DEAL_STAGES),
    // Validated but NOT persisted yet: the `deals` table has no stage-note
    // column and the audit/updates tables do not exist (docs/TASKS.md).
    // The parameter stays in the contract so the UI can pass it today and
    // start persisting the moment the schema lands — without a breaking
    // change to callers.
    note: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .min(1, 'The note cannot be empty.')
        .max(1000, 'Please use 1000 characters or fewer.')
        .optional(),
    ),
  })
  .strict();
