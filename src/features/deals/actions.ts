'use server';

import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { isRecordNotFoundError } from '@/server/prisma-errors';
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
