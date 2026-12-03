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
import { verifyCaptcha } from '@/server/security/turnstile-guard';
import { isRecordNotFoundError } from '@/server/prisma-errors';
import { recordId } from '@/server/validation';
import { enforceRateLimit, getClientKey } from '@/lib/rate-limit';
import {
  enquiryInputSchema,
  enquiryStatusSchema,
  type EnquiryStatusValue,
} from './schemas';

// AGENTS.md Section 8: public forms are rate limited. The in-memory store is
// per process; the shared-store escalation is tracked in docs/TASKS.md.
const PER_IP_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
// The global cap bounds an automated flood. Kept generous on purpose: a tight
// shared bucket is itself a denial-of-service against the only conversion path
// (a handful of IPs could exhaust it and block every genuine visitor). Abuse
// at this level should page an operator rather than reject real customers.
const GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };

const RATE_LIMITED_MESSAGE =
  'Too many submissions from this connection. Please try again in a few minutes.';

// Admin-only input: a record id. Kept local because it is not part of the
// public form contract in schemas.ts.
const enquiryIdSchema = recordId();

/**
 * Public contact form -> `enquiries`.
 *
 * Accepts a plain object (typed client leaf) or FormData (`<form action>`).
 * Every field is validated with Zod before the write; the returned error
 * message is safe to render and never contains database or internal detail.
 */
export async function submitEnquiry(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  // Phase 4: shared Upstash backstop BEFORE validation — 5 enquiries per hour
  // per client IP. Fail-open by design (see src/lib/rate-limit.ts); the
  // in-memory per-IP/global limits below remain the first line.
  const sharedLimit = await enforceRateLimit(await getClientKey(), 5, '1 h');

  if (!sharedLimit.ok) {
    return {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again in a few minutes.',
      },
    };
  }

  const parsed = enquiryInputSchema.safeParse(toActionInput(input));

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

  if (!checkRateLimit(`enquiry:${ip}`, PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  if (!checkRateLimit('enquiry:global', GLOBAL_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  // Bot protection before any database work (AGENTS.md Section 8). Skips
  // itself with one warning when TURNSTILE_SECRET_KEY is unset.
  const captcha = await verifyCaptcha(parsed.data.turnstileToken, ip);

  if (!captcha.ok) {
    return { ok: false, error: captcha.error };
  }

  try {
    let vehicleId: string | null = null;

    // A stale link or a tampered payload must fail with a field error, not a
    // foreign-key exception. The value can be the route SLUG (the vehicle
    // detail page passes its own param) or the primary key, so resolve both.
    if (parsed.data.vehicleId) {
      const vehicle = await prisma.vehicle.findFirst({
        where: {
          OR: [{ id: parsed.data.vehicleId }, { slug: parsed.data.vehicleId }],
        },
        select: { id: true },
      });

      if (!vehicle) {
        return {
          ok: false,
          error: {
            code: 'VALIDATION',
            message: 'That vehicle is no longer listed.',
            fieldErrors: {
              vehicleId: ['That vehicle is no longer listed.'],
            },
          },
        };
      }

      vehicleId = vehicle.id;
    }

    const created = await prisma.enquiry.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        message: parsed.data.message,
        ...(vehicleId ? { vehicleId } : {}),
      },
      select: { id: true },
    });

    return { ok: true, data: { id: created.id } };
  } catch {
    // Deliberately not logged: the error object can carry the submitted
    // personal data (AGENTS.md Section 8, never write personal data to logs).
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'We could not send your message. Please try again.',
      },
    };
  }
}

/**
 * Admin: move an enquiry through NEW -> CONTACTED -> RESOLVED / ARCHIVED.
 * Checks the staff role itself; middleware is never the only gate
 * (AGENTS.md Section 8).
 */
export async function updateEnquiryStatus(
  id: string,
  status: string,
): Promise<ActionResult<{ id: string; status: EnquiryStatusValue }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = enquiryIdSchema.safeParse(id);
  const statusParsed = enquiryStatusSchema.safeParse(status);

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
    const updated = await prisma.enquiry.update({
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
          message: 'That enquiry no longer exists.',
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
