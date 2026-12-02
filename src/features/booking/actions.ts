'use server';

import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';
import { isRecordNotFoundError } from '@/server/prisma-errors';
import { recordId } from '@/server/validation';
import {
  bookingInputSchema,
  bookingStatusSchema,
  type BookingStatusValue,
} from './schemas';

const PER_IP_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
// Generous on purpose: a tight shared bucket is a denial-of-service against the
// only conversion path (see the note in src/features/contact/actions.ts).
const GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };

const RATE_LIMITED_MESSAGE =
  'Too many booking requests from this connection. Please try again in a few minutes.';

const bookingIdSchema = recordId();

/**
 * Public viewing / test-drive request -> `bookings` with status PENDING.
 * A booking is never auto-confirmed: staff confirm it (DESIGN.md Screen 6C).
 */
export async function submitBooking(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = bookingInputSchema.safeParse(toActionInput(input));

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

  const ip = getClientIp({ headers: headers() });

  if (!checkRateLimit(`booking:${ip}`, PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  if (!checkRateLimit('booking:global', GLOBAL_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  try {
    // `vehicleId` is a required foreign key. Check first so a stale listing
    // returns a field error instead of a foreign-key exception.
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: parsed.data.vehicleId },
      select: { id: true, status: true },
    });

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
          code: 'CONFLICT',
          message: 'That vehicle has been sold. Please choose another.',
          fieldErrors: {
            vehicleId: ['That vehicle has been sold.'],
          },
        },
      };
    }

    const created = await prisma.booking.create({
      data: {
        vehicleId: parsed.data.vehicleId,
        customerName: parsed.data.name,
        customerEmail: parsed.data.email,
        customerPhone: parsed.data.phone,
        date: parsed.data.date,
        notes: parsed.data.notes,
        status: 'PENDING',
      },
      select: { id: true },
    });

    return { ok: true, data: { id: created.id } };
  } catch {
    // Not logged: the error object can carry submitted personal data
    // (AGENTS.md Section 8).
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'We could not request that booking. Please try again.',
      },
    };
  }
}

/**
 * Admin: confirm, complete or cancel a booking
 * (DESIGN.md Screen I). The 24-hour reminder is not implemented yet and is
 * tracked in docs/TASKS.md.
 */
export async function updateBookingStatus(
  id: string,
  status: string,
): Promise<ActionResult<{ id: string; status: BookingStatusValue }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = bookingIdSchema.safeParse(id);
  const statusParsed = bookingStatusSchema.safeParse(status);

  if (!idParsed.success || !statusParsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'That status update is not valid.',
      },
    };
  }

  try {
    const updated = await prisma.booking.update({
      where: { id: idParsed.data },
      data: { status: statusParsed.data },
      select: { id: true, status: true },
    });

    return { ok: true, data: updated };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'That booking no longer exists.',
        },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'That status could not be updated. Please try again.',
      },
    };
  }
}
