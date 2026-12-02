'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { isRecordNotFoundError } from '@/server/prisma-errors';
import { recordId } from '@/server/validation';
import { createCustomerSchema, updateCustomerSchema } from './schemas';

// Admin customer write actions (DESIGN.md Section 8, Admin Screen J) ->
// `customers` (prisma/schema.prisma). Customer rows hold personal data
// (phone, email, KRA PIN), so every action checks the staff role itself —
// middleware and the admin layout are never the only gates — and failures
// never echo database detail (AGENTS.md Section 8, Kenya DPA 2019). Until the
// Phase 7b migration is applied to the live project the Prisma calls fail
// into user-safe INTERNAL errors — never a crash.

const customerIdSchema = recordId('Select a valid customer.');

function validationError(error: z.ZodError): ActionError {
  const unknownFields = unrecognizedKeysError(error.issues);

  if (unknownFields) {
    return unknownFields;
  }

  // Object-level refinements (e.g. the update schema's "provide at least one
  // field") land in formErrors, where the generic copy would point at
  // nothing — surface them.
  const formMessage = error
    .flatten()
    .formErrors.find((message) => message.length > 0);

  return {
    code: 'VALIDATION',
    message: formMessage ?? 'Please check the highlighted fields and try again.',
    fieldErrors: toFieldErrors(error.flatten().fieldErrors),
  };
}

/**
 * Creates a customer record. PII in, so: staff-only, Zod-validated at the
 * boundary, and the phone number is normalised (spaces/dashes/parentheses
 * stripped) before storage.
 */
export async function createCustomer(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = createCustomerSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  try {
    const created = await prisma.customer.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        ...(parsed.data.email ? { email: parsed.data.email } : {}),
        ...(parsed.data.kraPin ? { kraPin: parsed.data.kraPin } : {}),
        vip: parsed.data.vip,
        ...(parsed.data.source ? { source: parsed.data.source } : {}),
        notificationPrefs: parsed.data.notificationPrefs,
        tags: parsed.data.tags,
      },
      select: { id: true },
    });

    return { ok: true, data: { id: created.id } };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The customer could not be saved. Please try again.',
      },
    };
  }
}

/**
 * Updates a customer record. Only provided fields change; an empty payload is
 * rejected by the schema. Omitted optional fields stay as they are.
 */
export async function updateCustomer(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = customerIdSchema.safeParse(id);

  if (!idParsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Select a valid customer.',
        fieldErrors: { id: ['Select a valid customer.'] },
      },
    };
  }

  const parsed = updateCustomerSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  try {
    const updated = await prisma.customer.update({
      where: { id: idParsed.data },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
        ...(parsed.data.email !== undefined ? { email: parsed.data.email } : {}),
        ...(parsed.data.kraPin !== undefined ? { kraPin: parsed.data.kraPin } : {}),
        ...(parsed.data.vip !== undefined ? { vip: parsed.data.vip } : {}),
        ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
        ...(parsed.data.notificationPrefs !== undefined
          ? { notificationPrefs: parsed.data.notificationPrefs }
          : {}),
        ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags } : {}),
      },
      select: { id: true },
    });

    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'That customer no longer exists.',
        },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The customer could not be updated. Please try again.',
      },
    };
  }
}
