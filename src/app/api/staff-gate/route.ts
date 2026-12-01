import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { constantTimeEqual } from '@/server/security/constant-time';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';
import {
  GATE_COOKIE,
  GATE_COOKIE_TTL_SECONDS,
  GATE_GLOBAL_RATE_LIMIT,
  GATE_RATE_LIMIT,
  MIN_PIN_LENGTH,
  signGateToken,
  staffLoginPath,
} from '@/server/security/staff-gate';

// Phase 3d auth hardening — pre-login PIN gate.
//
// The staff login page (at the path in STAFF_LOGIN_PATH) first asks for a
// PIN. This route compares it against STAFF_GATE_PIN server-side with a
// constant-time comparison and, on success, sets a short-lived HttpOnly
// Secure cookie carrying an HMAC-signed, client-IP-bound token (see
// src/server/security/staff-gate.ts) that the login page and the middleware
// verify before the credentials form (or the login POST) is allowed. The PIN
// is never present in the client bundle or the HTML source — it exists only
// in the server environment.

export const runtime = 'nodejs';

const bodySchema = z.object({
  pin: z.string().min(1).max(64),
});

const noStore = { 'Cache-Control': 'no-store' };

function json(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, { status, headers: { ...noStore, ...extraHeaders } });
}

export function GET() {
  // RFC 9110 §15.5.6: a 405 SHOULD include Allow. The gate only speaks POST.
  return new NextResponse(null, { status: 405, headers: { Allow: 'POST', ...noStore } });
}

function rateLimited(retryAfterSeconds: number): NextResponse {
  return json(
    {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Please try again later.',
      },
    },
    429,
    { 'Retry-After': String(retryAfterSeconds) },
  );
}

// STAFF_GATE_PIN is read directly here (fail closed when unset or below the
// minimum length). The schema documenting the environment lives in
// src/lib/env.ts; importing that module here would force its full required
// set (R2, Brevo, …) onto this route at request time, so this mirrors the
// established pattern in src/lib/supabase/middleware.ts.
function configuredPin(): string {
  const pin = (process.env.STAFF_GATE_PIN ?? '').trim();
  if (pin.length < MIN_PIN_LENGTH) return '';
  return pin;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Per-IP window first, then the global backstop (unspoofable aggregate).
  const perIp = checkRateLimit(`staff-gate:${ip}`, GATE_RATE_LIMIT);
  if (!perIp.allowed) return rateLimited(perIp.retryAfterSeconds);

  const global = checkRateLimit('staff-gate:global', GATE_GLOBAL_RATE_LIMIT);
  if (!global.allowed) return rateLimited(global.retryAfterSeconds);

  const pin = configuredPin();
  if (pin.length === 0) {
    return json(
      {
        ok: false,
        error: {
          code: 'NOT_CONFIGURED',
          message: 'Staff access is not configured.',
        },
      },
      503,
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return json(
      {
        ok: false,
        error: { code: 'VALIDATION', message: 'Enter the access PIN.' },
      },
      400,
    );
  }

  if (!constantTimeEqual(parsed.data.pin, pin)) {
    // Same message regardless of failure mode; never echo the configured
    // value or hint at its length. Rate limiting above caps guessing.
    return json(
      {
        ok: false,
        error: { code: 'INVALID_PIN', message: 'Incorrect PIN.' },
      },
      401,
    );
  }

  const token = await signGateToken(ip);
  if (!token) {
    // Cannot sign without a conforming secret — fail closed.
    return json(
      {
        ok: false,
        error: {
          code: 'NOT_CONFIGURED',
          message: 'Staff access is not configured.',
        },
      },
      503,
    );
  }

  const response = json({ ok: true, data: { verified: true } }, 200);
  response.cookies.set(GATE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: staffLoginPath(),
    maxAge: GATE_COOKIE_TTL_SECONDS,
  });

  return response;
}
