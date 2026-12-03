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
  sellStatusSchema,
  sellSubmissionInputSchema,
  type SellStatusValue,
} from './schemas';

const PER_IP_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
// Generous on purpose: a tight shared bucket is a denial-of-service against the
// only conversion path (see the note in src/features/contact/actions.ts).
const GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };

const RATE_LIMITED_MESSAGE =
  'Too many submissions from this connection. Please try again in a few minutes.';

const submissionIdSchema = recordId();

/**
 * Public "Sell or Trade In" form -> `sell_submissions`.
 *
 * Accepts a plain object or FormData. The handoff in docs/TASKS.md maps the
 * form's field names (owner_name, owner_email, make, model, year, mileage_km)
 * onto this contract.
 */
export async function submitSellSubmission(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  // Phase 4: shared Upstash backstop BEFORE validation — 3 submissions per
  // hour per client IP. Fail-open by design (see src/lib/rate-limit.ts); the
  // in-memory per-IP/global limits below remain the first line.
  const sharedLimit = await enforceRateLimit(await getClientKey(), 3, '1 h');

  if (!sharedLimit.ok) {
    return {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again in a few minutes.',
      },
    };
  }

  const parsed = sellSubmissionInputSchema.safeParse(toActionInput(input));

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

  if (!checkRateLimit(`sell:${ip}`, PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  if (!checkRateLimit('sell:global', GLOBAL_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  // Bot protection before the write (AGENTS.md Section 8). Skips itself with
  // one warning when TURNSTILE_SECRET_KEY is unset.
  const captcha = await verifyCaptcha(parsed.data.turnstileToken, ip);

  if (!captcha.ok) {
    return { ok: false, error: captcha.error };
  }

  try {
    const created = await prisma.sellSubmission.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        vehicleMake: parsed.data.vehicleMake,
        vehicleModel: parsed.data.vehicleModel,
        vehicleYear: parsed.data.vehicleYear,
        mileage: parsed.data.mileage,
        description: parsed.data.description,
        // Storage object URLs only (Phase 2): the browser uploaded the files
        // directly to the private `trade-in-photos` bucket, so no Base64,
        // Blob or file handling exists on this path.
        photos: parsed.data.photoUrls,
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
        message: 'We could not submit your valuation request. Please try again.',
      },
    };
  }
}

/**
 * Admin: move a valuation through NEW -> REVIEWING -> OFFER_MADE ->
 * ACCEPTED / REJECTED.
 */
export async function updateSellSubmissionStatus(
  id: string,
  status: string,
): Promise<ActionResult<{ id: string; status: SellStatusValue }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const idParsed = submissionIdSchema.safeParse(id);
  const statusParsed = sellStatusSchema.safeParse(status);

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
    const updated = await prisma.sellSubmission.update({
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
          message: 'That valuation request no longer exists.',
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
