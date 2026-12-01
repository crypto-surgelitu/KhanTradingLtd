// Shared Phase 3d staff-gate helpers. Edge-safe: uses only the Web Crypto
// API (crypto.subtle), which is available in both the Edge middleware and
// the Node runtime (global since Node 18). STAFF_LOGIN_PATH / STAFF_GATE_PIN
// are read from the environment directly (with documented fallbacks) because
// the middleware cannot import src/lib/env.ts; the Zod schema documenting
// both variables lives in src/lib/env.ts.

export const GATE_COOKIE = 'staff_gate_verified';
export const GATE_COOKIE_TTL_SECONDS = 10 * 60; // short-lived, per task spec

// Minimum length of the configured PIN. Enforced identically by the issuer
// (the /api/staff-gate route) AND the verifier (gateKey below): a sub-minimum
// secret can never mint or accept a token (fail closed on both sides).
export const MIN_PIN_LENGTH = 6;

export const GATE_RATE_LIMIT: Readonly<{ limit: number; windowMs: number }> = {
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

export const LOGIN_RATE_LIMIT: Readonly<{ limit: number; windowMs: number }> = {
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

// Global backstops: per-IP keys can be diluted by clients that control their
// apparent address on hosts that forward spoofable headers, so every
// sensitive endpoint also carries a hard aggregate cap. Legit usage is a few
// attempts per hour; these bounds stop unbounded brute force at the cost of
// a bounded lockout window under abuse (documented in docs/API.md).
export const GATE_GLOBAL_RATE_LIMIT: Readonly<{ limit: number; windowMs: number }> = {
  limit: 60,
  windowMs: 10 * 60 * 1000,
};

export const LOGIN_GLOBAL_RATE_LIMIT: Readonly<{ limit: number; windowMs: number }> = {
  limit: 30,
  windowMs: 10 * 60 * 1000,
};

// STAFF_LOGIN_PATH validation is centralised HERE (single validator): the
// value must start with '/', contain only lowercase path characters, and
// must not live under /admin (where it would collide with the admin gate).
// Anything else falls back to the default so a bad value can never be used
// as a cookie Path or redirect target.
const STAFF_PATH_PATTERN = /^\/[a-z0-9-_]+(?:\/[a-z0-9-_]+)*$/;

export function staffLoginPath(): string {
  const raw = process.env.STAFF_LOGIN_PATH ?? '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (
    trimmed.length > 0 &&
    trimmed !== '/admin' &&
    !trimmed.startsWith('/admin/') &&
    STAFF_PATH_PATTERN.test(trimmed)
  ) {
    return trimmed;
  }
  return '/staff-access';
}

// --- Signed gate token -----------------------------------------------------
// The gate cookie is NOT a plain constant: its value is an HMAC-SHA256
// signature over `staff-gate|<expiry>|<client-ip>`, keyed by STAFF_GATE_PIN.
// Readers verify server-side with the request's own IP, so a token is bound
// to the client that passed the gate (the login page renders the credentials
// form only for a verified token, and the middleware rejects login POSTs
// without one). Clients can never forge a valid token.

async function gateKey(): Promise<CryptoKey | null> {
  const secret = (process.env.STAFF_GATE_PIN ?? '').trim();
  if (secret.length < MIN_PIN_LENGTH) return null;
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const standard = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = standard + '='.repeat((4 - (standard.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Clock-skew allowance for the server-side expiry check (the browser also
// enforces Max-Age on its own clock).
const GATE_TOKEN_SKEW_SECONDS = 30;

function gateTokenPayload(expiresAt: number, ip: string): string {
  return `staff-gate|${expiresAt}|${ip}`;
}

/** Returns a fresh signed token bound to the given client IP, or null when
 * STAFF_GATE_PIN is unset or below the minimum length. */
export async function signGateToken(ip: string): Promise<string | null> {
  const key = await gateKey();
  if (!key) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + GATE_COOKIE_TTL_SECONDS;
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(gateTokenPayload(expiresAt, ip)),
  );
  return `${expiresAt}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

/** Returns true only for an unexpired, correctly signed token bound to the
 * same client IP. */
export async function verifyGateToken(
  token: string | null | undefined,
  ip: string,
): Promise<boolean> {
  if (!token) return false;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return false;

  const payload = token.slice(0, dot);
  const expiresAt = Number(payload);
  if (!Number.isInteger(expiresAt)) return false;
  if (expiresAt < Math.floor(Date.now() / 1000) - GATE_TOKEN_SKEW_SECONDS) {
    return false;
  }

  const key = await gateKey();
  if (!key) return false;

  let signature: Uint8Array<ArrayBuffer>;
  try {
    signature = base64UrlToBytes(token.slice(dot + 1));
  } catch {
    return false;
  }

  return crypto.subtle.verify(
    'HMAC',
    key,
    signature,
    new TextEncoder().encode(gateTokenPayload(expiresAt, ip)),
  );
}
