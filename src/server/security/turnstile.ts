// Cloudflare Turnstile server-side validation (AGENTS.md Section 8: public
// forms must be bot protected).
//
// Pure module on purpose: no Next.js or environment imports, so the decision
// logic can be unit tested without booting the app. The environment-aware
// wrapper is src/server/security/turnstile-guard.ts.
//
// Contract: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

export const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Cloudflare's own guidance is to keep the server-side call short; a slow
// verification must not hold a form submission (or a serverless invocation)
// open indefinitely.
const DEFAULT_TIMEOUT_MS = 5_000;

export type TurnstileFailureReason =
  /** No token reached the server: the widget was not rendered or not solved. */
  | 'missing-token'
  /** Cloudflare answered, and the answer was "not valid". */
  | 'rejected'
  /** Cloudflare could not be reached or answered unexpectedly. */
  | 'unavailable';

export type TurnstileVerification =
  | { ok: true }
  | { ok: false; reason: TurnstileFailureReason };

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface VerifyTurnstileOptions {
  secret: string;
  token: string | undefined;
  /** The visitor IP, when a trustworthy value is available. */
  remoteIp?: string;
  timeoutMs?: number;
  /** Injectable for tests; defaults to the global fetch. */
  fetchImpl?: FetchLike;
}

interface SiteverifyBody {
  success?: unknown;
}

// Cloudflare rejects `remoteip: "unknown"`, which is what getClientIp()
// returns when no trustworthy value exists (local dev, no proxy).
const IP_SHAPE = /^[0-9a-fA-F.:]{2,45}$/;

function usableIp(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return IP_SHAPE.test(trimmed) ? trimmed : null;
}

export async function verifyTurnstileResponse({
  secret,
  token,
  remoteIp,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = fetch,
}: VerifyTurnstileOptions): Promise<TurnstileVerification> {
  const trimmedToken = typeof token === 'string' ? token.trim() : '';

  // Do not spend a network round trip on a request that cannot pass.
  if (trimmedToken.length === 0) {
    return { ok: false, reason: 'missing-token' };
  }

  if (secret.trim().length === 0) {
    return { ok: false, reason: 'unavailable' };
  }

  const body = new URLSearchParams();
  body.set('secret', secret);
  body.set('response', trimmedToken);

  const ip = usableIp(remoteIp);
  if (ip) body.set('remoteip', ip);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: controller.signal,
      cache: 'no-store',
    });

    // A non-2xx answer is Cloudflare being unavailable, not a visitor being
    // rejected: the two must not collapse into one message, because the
    // operator fix is different.
    if (!response.ok) {
      return { ok: false, reason: 'unavailable' };
    }

    const payload = (await response.json()) as SiteverifyBody;

    return payload.success === true
      ? { ok: true }
      : { ok: false, reason: 'rejected' };
  } catch {
    // Timeout, DNS failure, malformed JSON. Never rethrow: the caller turns
    // this into a typed ActionResult.
    return { ok: false, reason: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}
