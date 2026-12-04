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
const GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };

const RATE_LIMITED_MESSAGE =
  'Too many submissions from this connection. Please try again in a few minutes.';

const enquiryIdSchema = recordId();

export async function submitEnquiry(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  // Phase 4: shared Upstash backstop BEFORE validation — 5 enquiries per hour
  // per client IP. Fail-open by design (see src/lib/rate-limit.ts).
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

  // Bot protection before any database work (AGENTS.md Section 8).
  // DEV BYPASS: Turnstile disabled in development so local testing works
  // without a valid site key. Production keeps the fail-closed behaviour.
  if (process.env.NODE_ENV !== 'development') {
    const captcha = await verifyCaptcha(parsed.data.turnstileToken, ip);

    if (!captcha.ok) {
      return { ok: false, error: captcha.error };
    }
  }

  try {
    let vehicleId: string | null = null;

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
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'We could not send your message. Please try again.',
      },
    };
  }
}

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