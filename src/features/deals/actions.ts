'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { isRecordNotFoundError } from '@/server/prisma-errors';
import { recordId } from '@/server/validation';
import {
  createDealSchema,
  moveDealStageSchema,
  type DealStageValue,
} from './schemas';

// Admin deal write actions (DESIGN.md Section 8, Admin Screens G and H) ->
// `deals` (prisma/schema.prisma). Every action checks the staff role itself;
// middleware and the admin layout are never the only gates (AGENTS.md
// Section 8). Until the Phase 7b migration is applied to the live project the
// Prisma calls fail into user-safe INTERNAL errors — never a crash.

// The `reference` column is unique; a duplicate surfaces Prisma's P2002.
function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  return (error as { code?: unknown }).code === 'P2002';
}

/**
 * Creates a deal and links it to its customer and vehicle. FK existence is
 * checked first so a stale link becomes a field error, not a foreign-key
 * exception. A deal cannot be created on a vehicle that is already sold.
 */
export async function createDeal(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = createDealSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    const unknownFields = unrecognizedKeysError(parsed.error.issues);

    if (unknownFields) {
      return { ok: false, error: unknownFields };
    }

    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Please check the highlighted fields and try again.',
        fieldErrors: toFieldErrors(parsed.error.flatten().fieldErrors),
      },
    };
  }

  try {
    // The vehicle id may be the primary key or the listing slug (the admin
    // pages carry the same values the public pages do), so resolve both.
    const [customer, vehicle] = await Promise.all([
      prisma.customer.findFirst({
        where: { id: parsed.data.customerId, deletedAt: null },
        select: { id: true },
      }),
      prisma.vehicle.findFirst({
        where: {
          OR: [{ id: parsed.data.vehicleId }, { slug: parsed.data.vehicleId }],
        },
        select: { id: true, status: true },
      }),
    ]);

    if (!customer) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'That customer no longer exists.',
          fieldErrors: { customerId: ['That customer no longer exists.'] },
        },
      };
    }

    if (!vehicle) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'That vehicle is no longer listed.',
          fieldErrors: { vehicleId: ['That vehicle is no longer listed.'] },
        },
      };
    }

    if (vehicle.status === 'SOLD') {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'That vehicle has already been sold.',
          fieldErrors: { vehicleId: ['That vehicle has already been sold.'] },
        },
      };
    }

    const created = await prisma.deal.create({
      data: {
        customerId: customer.id,
        vehicleId: vehicle.id,
        type: parsed.data.type,
        stage: parsed.data.stage,
        ...(parsed.data.reference ? { reference: parsed.data.reference } : {}),
        ...(parsed.data.assignedToUserId
          ? { assignedToUserId: parsed.data.assignedToUserId }
          : {}),
        ...(parsed.data.agreedPrice !== undefined
          ? { agreedPrice: parsed.data.agreedPrice }
          : {}),
        depositPaid: parsed.data.depositPaid ?? 0,
        balanceDue: parsed.data.balanceDue ?? 0,
        onHold: parsed.data.onHold,
      },
      select: { id: true },
    });

    return { ok: true, data: { id: created.id } };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        error: {
          code: 'CONFLICT',
          message: 'That reference is already in use. Please use another.',
          fieldErrors: { reference: ['That reference is already in use.'] },
        },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The deal could not be created. Please try again.',
      },
    };
  }
}

/**
 * Moves a deal to another pipeline stage (DESIGN.md Section 7.1). The
 * optional note is validated but not persisted yet — no stage-note column or
 * audit/updates tables exist (docs/TASKS.md); it stays in the contract so
 * callers do not change when the schema lands. The audit-log write and client
 * notification that AGENTS.md Section 8 requires for stage changes land with
 * those tables.
 */
export async function moveDealStage(
  id: string,
  stage: string,
  note?: string,
): Promise<ActionResult<{ id: string; stage: DealStageValue }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = moveDealStageSchema.safeParse({ id, stage, note });

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'That stage change is not valid.',
        fieldErrors: toFieldErrors(parsed.error.flatten().fieldErrors),
      },
    };
  }

  try {
    const updated = await prisma.deal.update({
      where: { id: parsed.data.id },
      data: { stage: parsed.data.stage },
      select: { id: true, stage: true },
    });

    return { ok: true, data: updated };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'That deal no longer exists.',
        },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The deal stage could not be updated. Please try again.',
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Remaining deal actions (Phase B3): hold, cancel, record payment
// ---------------------------------------------------------------------------

// Admin-only inputs kept local (same precedent as the enquiry id schema in
// src/features/contact/actions.ts) — these are not part of the form contract
// in schemas.ts.
const dealIdSchema = recordId('Select a valid deal.');

// Money arrives as a number or a stringified number with possible thousands
// separators ("2,500,000"), like the shipped public forms.
const paymentAmountSchema = z.preprocess(
  (value) =>
    typeof value === 'string' ? value.replace(/[,\s]/g, '') : value,
  z.coerce
    .number({ invalid_type_error: 'Enter a valid amount.' })
    .positive('Enter an amount greater than 0.')
    .max(999_999_999_999, 'Enter a smaller amount.'),
);

// A checkbox `<form action>` sends "on", so normalise like the consent
// schema does before the boolean check.
const onHoldSchema = z.preprocess(
  (value) => (value === 'on' || value === 'true' ? true : value),
  z.boolean({ invalid_type_error: 'That hold state is not valid.' }),
);

/**
 * Puts a deal on hold (or releases it). The hold flag is a scheduler signal
 * for the team; it does not move the stage.
 */
export async function putDealOnHold(
  id: string,
  onHold: boolean,
): Promise<ActionResult<{ id: string; onHold: boolean }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = dealIdSchema.safeParse(id);
  const onHoldParsed = onHoldSchema.safeParse(onHold);

  if (!idParsed.success || !onHoldParsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'That hold change is not valid.',
        fieldErrors: !idParsed.success
          ? { id: ['Select a valid deal.'] }
          : undefined,
      },
    };
  }

  try {
    const updated = await prisma.deal.update({
      where: { id: idParsed.data },
      data: { onHold: onHoldParsed.data },
      select: { id: true, onHold: true },
    });

    return { ok: true, data: updated };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That deal no longer exists.' },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The hold state could not be updated. Please try again.',
      },
    };
  }
}

/**
 * Cancels a deal. The schema has no CANCELLED stage enum, so per the Phase B3
 * contract a cancelled deal is marked stage COMPLETED + onHold true — the
 * combination is what identifies it as cancelled rather than delivered.
 * NOTE (flagged for the owner): getDealsStats / getDealsPipeline count
 * COMPLETED rows, so cancelled deals currently land in the completed numbers;
 * the right fix is a CANCELLED stage (or cancelledAt column) in a future
 * migration, after which the stage/count filters should exclude onHold rows.
 */
export async function cancelDeal(
  id: string,
): Promise<ActionResult<{ id: string; stage: DealStageValue; onHold: boolean }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = dealIdSchema.safeParse(id);

  if (!idParsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Select a valid deal.',
        fieldErrors: { id: ['Select a valid deal.'] },
      },
    };
  }

  try {
    const updated = await prisma.deal.update({
      where: { id: idParsed.data },
      data: { stage: 'COMPLETED', onHold: true },
      select: { id: true, stage: true, onHold: true },
    });

    return { ok: true, data: updated };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That deal no longer exists.' },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The deal could not be cancelled. Please try again.',
      },
    };
  }
}

/**
 * Records a payment on a deal: increments `depositPaid` and decrements
 * `balanceDue` by the same amount in one atomic update. Amounts above the
 * outstanding balance are rejected with a field error so the balance can
 * never go negative.
 */
export async function recordPayment(
  id: string,
  amount: number,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = dealIdSchema.safeParse(id);
  const amountParsed = paymentAmountSchema.safeParse(amount);

  if (!idParsed.success || !amountParsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'That payment is not valid.',
        fieldErrors: !amountParsed.success
          ? { amount: ['Enter an amount greater than 0.'] }
          : undefined,
      },
    };
  }

  try {
    const deal = await prisma.deal.findUnique({
      where: { id: idParsed.data },
      select: { id: true, balanceDue: true },
    });

    if (!deal) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That deal no longer exists.' },
      };
    }

    if (amountParsed.data > Number(deal.balanceDue)) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'That amount exceeds the outstanding balance.',
          fieldErrors: {
            amount: ['That amount exceeds the outstanding balance.'],
          },
        },
      };
    }

    const updated = await prisma.deal.update({
      where: { id: deal.id },
      data: {
        depositPaid: { increment: amountParsed.data },
        balanceDue: { decrement: amountParsed.data },
      },
      select: { id: true },
    });

    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That deal no longer exists.' },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The payment could not be recorded. Please try again.',
      },
    };
  }
}
