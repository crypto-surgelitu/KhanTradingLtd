import 'server-only';

import { env } from '@/lib/env';
import type { ActionError } from '@/server/action-contract';
import { verifyTurnstileResponse } from './turnstile';

// Environment-aware Turnstile gate shared by every public form action
// (contact, sell/trade-in, booking).
//
// Why it can be a no-op: `.env.local` does not carry Turnstile keys yet, and
// failing every submission closed in development would block the only
// conversion path. Missing keys therefore log ONE warning and skip
// verification (the task's explicit requirement, and the same pattern the
// staff gate uses for its own missing PIN — except that gate fails closed
// because it protects the admin panel).
//
// Setting TURNSTILE_SECRET_KEY flips verification to mandatory for every
// caller. Do not set it before the widget is rendered on all three forms
// (Phase 5b), or those forms will reject every honest visitor.

let warnedAboutMissingSecret = false;
let warnedAboutPartialConfig = false;

const MISSING_TOKEN_MESSAGE = 'Please complete the verification challenge.';
const REJECTED_MESSAGE =
  'That verification did not pass. Please complete it again and resubmit.';
const UNAVAILABLE_MESSAGE =
  'We could not verify that you are human right now. Please try again in a moment.';
const MISCONFIGURED_MESSAGE =
  'This form is temporarily unavailable. Please contact us by phone or WhatsApp and we will take your details directly.';

export type CaptchaOutcome = { ok: true } | { ok: false; error: ActionError };

function warnMissingSecretOnce(): void {
  if (warnedAboutMissingSecret) return;
  warnedAboutMissingSecret = true;
  // Deliberately console.warn: the repository has no logger module yet
  // (src/lib has none), and this line contains no secret, token or personal
  // data. It must stay loud enough to be noticed before launch.
  console.warn(
    '[turnstile][SECURITY] TURNSTILE_SECRET_KEY is not set: public form bot protection is skipped. Set it before launch (AGENTS.md Section 8).'
  );
}

function warnPartialConfigOnce(): void {
  if (warnedAboutPartialConfig) return;
  warnedAboutPartialConfig = true;
  console.error(
    '[turnstile][SECURITY] NEXT_PUBLIC_TURNSTILE_SITE_KEY is set but TURNSTILE_SECRET_KEY is not: the widget is rendered and the server cannot verify it. Public forms are refusing submissions until both keys are configured.'
  );
}

export async function verifyCaptcha(
  token: string | undefined,
  remoteIp: string
): Promise<CaptchaOutcome> {
  const secret = env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    // A rendered widget with no server secret is a misconfiguration, not a
    // development convenience: failing open there would accept every
    // submission while the UI claims the visitor was verified.
    if (env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      warnPartialConfigOnce();
      return {
        ok: false,
        error: { code: 'INTERNAL', message: MISCONFIGURED_MESSAGE },
      };
    }

    warnMissingSecretOnce();
    return { ok: true };
  }

  const result = await verifyTurnstileResponse({ secret, token, remoteIp });

  if (result.ok) {
    return { ok: true };
  }

  if (result.reason === 'unavailable') {
    // Fail closed, with copy that does not blame the visitor. Bot protection
    // is a security control, so an unverifiable submission is not accepted.
    return {
      ok: false,
      error: { code: 'INTERNAL', message: UNAVAILABLE_MESSAGE },
    };
  }

  const message =
    result.reason === 'missing-token' ? MISSING_TOKEN_MESSAGE : REJECTED_MESSAGE;

  return {
    ok: false,
    error: {
      code: 'VALIDATION',
      message,
      fieldErrors: { turnstileToken: [message] },
    },
  };
}
