// In-memory sliding-window rate limiter (AGENTS.md Section 8: login and
// public form endpoints must be rate limited).
//
// State lives per process/isolate: adequate for a single-instance
// deployment. On multi-instance hosts (Vercel isolates, edge regions) the
// effective ceiling is `limit × live instances` and state resets on cold
// start — see docs/API.md and docs/TASKS.md for the shared-store escalation
// (Upstash/Redis/Vercel WAF) required before launch at scale.
//
// Keys are caller-defined (for example `staff-gate:<ip>`); each bucket keeps
// the timestamps of accepted attempts plus an expiry. The store is bounded
// (MAX_BUCKETS with lazy eviction), so a client-controlled key cannot grow
// memory without limit. The Map lives on globalThis so dev hot-reloads and
// separate module graphs share one store per process.

interface Bucket {
  timestamps: number[];
  expiresAt: number;
}

const MAX_BUCKETS = 10_000;

const globalStore = globalThis as typeof globalThis & {
  __khanRateLimitBuckets?: Map<string, Bucket>;
};

const buckets = (globalStore.__khanRateLimitBuckets ??= new Map<string, Bucket>());

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  /** Maximum number of attempts allowed inside the window. */
  limit: number;
  /** Sliding window duration in milliseconds. */
  windowMs: number;
}

function evictIfNeeded(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;

  // First pass: drop expired buckets.
  for (const [key, bucket] of buckets) {
    if (bucket.expiresAt <= now) buckets.delete(key);
  }
  if (buckets.size <= MAX_BUCKETS) return;

  // Still over the cap: evict the soonest-expiring buckets.
  const over = buckets.size - MAX_BUCKETS;
  const ordered = [...buckets.entries()].sort(
    (a, b) => a[1].expiresAt - b[1].expiresAt,
  );
  for (let i = 0; i < over; i += 1) {
    buckets.delete(ordered[i][0]);
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  now = Date.now(),
): RateLimitResult {
  const existing = buckets.get(key);
  if (existing && existing.expiresAt <= now) {
    buckets.delete(key);
  }

  const windowStart = now - options.windowMs;
  const hits = (existing && existing.expiresAt > now ? existing.timestamps : []).filter(
    (timestamp) => timestamp > windowStart,
  );

  if (hits.length >= options.limit) {
    // Oldest accepted attempt (hits is insertion-ordered but the clock can
    // step backwards, so take the true minimum; bounded by `limit`).
    const oldest = Math.min(...hits);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + options.windowMs - now) / 1000),
    );
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  hits.push(now);
  evictIfNeeded(now);
  buckets.set(key, { timestamps: hits, expiresAt: now + options.windowMs });

  return {
    allowed: true,
    remaining: options.limit - hits.length,
    retryAfterSeconds: 0,
  };
}

/** Operational override (future admin tooling): clears one key's window. */
export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

// Client IP extraction. Trust model:
// 1. `request.ip` — platform-attested by the host when populated (Vercel
//    computes it from the edge network); harmless no-op elsewhere.
// 2. `x-real-ip` / `x-forwarded-for` — used as fallbacks; each candidate is
//    strictly validated (real IPv4 dotted-quad with octets 0–255, or an
//    IPv6-shaped value containing ':'). Arbitrary hex strings are rejected,
//    so the header can only be spoofed with plausible addresses.
// 3. 'unknown' — no usable value (local dev without a proxy). Every such
//    request shares one bucket.
//
// On hosts whose proxies do NOT overwrite forwarding headers, per-IP keys
// remain dilutable by spoofing — that residual is bounded by the global
// caps applied in the middleware and the gate route (see staff-gate.ts).
const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV6_PATTERN = /^[0-9a-fA-F:]{2,45}$/;

function validIp(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 45) return null;

  const ipv4 = IPV4_PATTERN.exec(trimmed);
  if (ipv4) {
    const octets = ipv4.slice(1).map(Number);
    return octets.every((octet) => octet >= 0 && octet <= 255) ? trimmed : null;
  }

  if (trimmed.includes(':')) {
    return IPV6_PATTERN.test(trimmed) ? trimmed : null;
  }

  return null;
}

export function getClientIp(request: { headers: Headers; ip?: string }): string {
  const platform = validIp(request.ip);
  if (platform) return platform;

  const real = validIp(request.headers.get('x-real-ip'));
  if (real) return real;

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    for (const candidate of forwarded.split(',')) {
      const first = validIp(candidate);
      if (first) return first;
    }
  }

  return 'unknown';
}
