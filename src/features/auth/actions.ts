'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionResult,
} from '@/server/action-contract';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';

// Phase D1 — public authentication (Supabase Auth only, per the task; the
// staff gate on STAFF_LOGIN_PATH is a separate flow and is untouched).
//
// These are server actions: sessions are created/cleared server-side with the
// SSR client (`createClient().auth`), which writes the auth cookies through
// its cookie adapter. Failures never leak Supabase detail — every message is
// user-safe (AGENTS.md Section 7). Rate limits per IP follow AGENTS.md
// Section 8 for public credentials endpoints (the in-memory store is per
// process; the shared-store escalation is tracked in docs/TASKS.md).

const PER_IP_LIMIT = { limit: 10, windowMs: 10 * 60 * 1000 };

const RATE_LIMITED_MESSAGE =
  'Too many attempts from this connection. Please try again in a few minutes.';

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254, 'Please use 254 characters or fewer.');

// bcrypt caps passwords at 72 bytes, so longer inputs are rejected up front
// instead of surfacing a Supabase error.
const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters for your password.')
  .max(72, 'Please use 72 characters or fewer for your password.');

const signupSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    name: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(120, 'Please use 120 characters or fewer.'),
  })
  .strict();

const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Please enter your password.').max(72),
  })
  .strict();

function validationError(error: z.ZodError): {
  code: 'VALIDATION';
  message: string;
  fieldErrors: Record<string, string[]>;
} {
  const unknownFields = unrecognizedKeysError(error.issues);

  if (unknownFields) {
    return {
      code: 'VALIDATION',
      message: unknownFields.message,
      fieldErrors: unknownFields.fieldErrors ?? {},
    };
  }

  return {
    code: 'VALIDATION',
    message: 'Please check the highlighted fields and try again.',
    fieldErrors: toFieldErrors(error.flatten().fieldErrors),
  };
}

function isRateLimitMessage(message: string): boolean {
  return /429|too many|rate limit/i.test(message);
}

function isAlreadyRegisteredMessage(message: string): boolean {
  return /already registered|already been registered/i.test(message);
}

function isNotConfirmedMessage(message: string): boolean {
  return /not confirmed|confirm your email/i.test(message);
}

function supabaseErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return '';
}

/**
 * Public signup. Creates the Supabase Auth user with `name` in the user
 * metadata; the Phase D1 database trigger provisions the matching public
 * `users` row so saved-vehicle FKs resolve. If the email is already
 * registered, a CONFLICT error is returned instead of leaking which emails
 * exist in a different way than Supabase already reveals.
 */
export async function signup(
  input: unknown,
): Promise<ActionResult<{ userId: string }>> {
  const parsed = signupSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  const ip = getClientIp({ headers: headers() });

  if (!checkRateLimit(`public-signup:${ip}`, PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { name: parsed.data.name } },
  });

  if (error) {
    const message = supabaseErrorMessage(error);

    if (isAlreadyRegisteredMessage(message)) {
      return {
        ok: false,
        error: {
          code: 'CONFLICT',
          message: 'An account with that email already exists. Please log in instead.',
          fieldErrors: { email: ['An account with that email already exists.'] },
        },
      };
    }

    if (isRateLimitMessage(message)) {
      return {
        ok: false,
        error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
      };
    }

    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'We could not create your account. Please try again.',
      },
    };
  }

  // With email confirmation enabled (the default), a fresh signup returns the
  // user but no session. An obfuscated response (user: null) means the email
  // already exists unconfirmed — still a success, Supabase re-sent the
  // confirmation email.
  return { ok: true, data: { userId: data.user?.id ?? '' } };
}

/**
 * Public login. Wrong credentials and unknown emails get the SAME message (no
 * account enumeration); unconfirmed emails get a distinct, actionable one.
 */
export async function login(
  input: unknown,
): Promise<ActionResult<{ userId: string }>> {
  const parsed = loginSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  const ip = getClientIp({ headers: headers() });

  if (!checkRateLimit(`public-login:${ip}`, PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const message = supabaseErrorMessage(error);

    if (isNotConfirmedMessage(message)) {
      return {
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Please confirm your email address first.',
        },
      };
    }

    if (isRateLimitMessage(message)) {
      return {
        ok: false,
        error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
      };
    }

    // Same copy for unknown email and wrong password.
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'The email or password is incorrect.',
      },
    };
  }

  return { ok: true, data: { userId: data.user.id } };
}

/**
 * Clears the session. Idempotent — logging out with no session succeeds.
 */
export async function logout(): Promise<ActionResult<{ signedOut: true }>> {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'You could not be logged out. Please try again.',
      },
    };
  }

  return { ok: true, data: { signedOut: true } };
}
