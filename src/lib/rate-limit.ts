import { headers } from 'next/headers';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { env } from '@/lib/env';

// Phase 4 — shared (cross-instance) rate limiting for the public form actions
// (AGENTS.md Section 8: the in-memory limiter in
// src/server/security/rate-limit.ts is per process/isolate, so on Vercel the
// real ceiling was "limit x live instances"). This module is a sliding-window
// Upstash backstop on top of that first line.
//
// FAIL-OPEN BY DESIGN: rate limiting is defense-in-depth, not the primary
// control. If the Upstash credentials are missing (local dev, CI) or a request
// throws (outage, budget, misconfiguration), enforceRateLimit returns
// { ok: true, remaining: limit } with one warning — it must NEVER hard-block
// the site or crash a submission. The in-memory limiter in each action keeps
// running regardless.

export type RateLimitWindow = '1 m' | '5 m' | '1 h';

/**
 * The client key is the request's IP from the platform-attested
 * `x-forwarded-for` header (first comma-segment; the proxy overwrites
 * client-supplied values — see the Phase 3d notes on the same header in
 * src/server/security/rate-limit.ts). Falls back to the stable constant
 * 'unknown' when no header is present. Do NOT build a second IP utility:
 * this is the one for the Upstash layer.
 */
export async function getClientKey(): Promise<string> {
  const forwarded = headers().get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim();
  return ip && ip.length > 0 ? ip : 'unknown';
}

// Ratelimit instances are fixed-window configs, so cache one per
// (limit, window) pair. Never constructed when credentials are missing.
const limiters = new Map<string, Ratelimit>();

function getLimiter(limit: number, window: RateLimitWindow): Ratelimit | null {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    console.warn(
      '[rate-limit] Upstash credentials missing — limiter disabled (fail-open).',
    );
    return null;
  }

  const cacheKey = `${limit}:${window}`;
  const cached = limiters.get(cacheKey);

  if (cached) {
    return cached;
  }

  const limiter = new Ratelimit({
    redis: new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    }),
    limiter: Ratelimit.slidingWindow(limit, window),
    prefix: 'rate-limit',
  });

  limiters.set(cacheKey, limiter);
  return limiter;
}

/**
 * Enforces a sliding-window limit for `key`. Returns `{ ok: true }` (fail
 * open) whenever the credentials are unset or Upstash errors; only a
 * definitive limit hit returns `ok: false`.
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  window: RateLimitWindow,
): Promise<{ ok: boolean; remaining: number }> {
  const limiter = getLimiter(limit, window);

  if (!limiter) {
    return { ok: true, remaining: limit };
  }

  try {
    const result = await limiter.limit(key);
    return { ok: result.success, remaining: result.remaining };
  } catch (error) {
    // Never let a rate-limit outage take down the only conversion path.
    console.warn(
      '[rate-limit] Upstash request failed — failing open.',
      error instanceof Error ? error.message : 'unknown error',
    );
    return { ok: true, remaining: limit };
  }
}
