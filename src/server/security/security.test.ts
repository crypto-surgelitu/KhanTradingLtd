import { afterEach, describe, expect, it } from 'vitest';
import { constantTimeEqual } from './constant-time';
import { checkRateLimit, getClientIp, resetRateLimit } from './rate-limit';
import { signGateToken, staffLoginPath, verifyGateToken } from './staff-gate';

const PIN_ENV = 'STAFF_GATE_PIN';
const PATH_ENV = 'STAFF_LOGIN_PATH';

afterEach(() => {
  delete process.env[PIN_ENV];
  delete process.env[PATH_ENV];
});

describe('constantTimeEqual', () => {
  it('accepts equal strings', () => {
    expect(constantTimeEqual('4831', '4831')).toBe(true);
  });

  it('rejects different strings of the same length', () => {
    expect(constantTimeEqual('4831', '1843')).toBe(false);
  });

  it('rejects strings of different lengths without leaking length', () => {
    expect(constantTimeEqual('483', '4831')).toBe(false);
    expect(constantTimeEqual('', '4831')).toBe(false);
    expect(constantTimeEqual('4831', '')).toBe(false);
  });
});

describe('checkRateLimit (sliding window)', () => {
  it('allows attempts up to the limit, then blocks', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 3, windowMs: 10_000 };
    expect(checkRateLimit(key, options, 1_000).allowed).toBe(true);
    expect(checkRateLimit(key, options, 2_000).allowed).toBe(true);
    expect(checkRateLimit(key, options, 3_000).allowed).toBe(true);
    expect(checkRateLimit(key, options, 4_000).allowed).toBe(false);
  });

  it('slides the window so expired attempts no longer count', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 2, windowMs: 10_000 };
    checkRateLimit(key, options, 1_000);
    checkRateLimit(key, options, 2_000);
    expect(checkRateLimit(key, options, 3_000).allowed).toBe(false);
    // The attempt at t=1_000 is now outside the window (10s).
    expect(checkRateLimit(key, options, 11_001).allowed).toBe(true);
  });

  it('reports the seconds until the oldest attempt expires', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 1, windowMs: 10_000 };
    checkRateLimit(key, options, 1_000);
    const result = checkRateLimit(key, options, 3_000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfterSeconds).toBe(8);
  });

  it('does not count blocked attempts and does not extend the window', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 1, windowMs: 10_000 };
    checkRateLimit(key, options, 1_000);
    expect(checkRateLimit(key, options, 2_000).allowed).toBe(false);
    // Retry after the single counted attempt (t=1_000) has expired: the
    // blocked attempts at t=2_000 were never recorded, so the request is
    // allowed again at t=11_001.
    expect(checkRateLimit(key, options, 11_001).allowed).toBe(true);
  });

  it('takes the true oldest attempt when the clock steps backwards', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 2, windowMs: 10_000 };
    checkRateLimit(key, options, 9_000); // allowed, recorded
    checkRateLimit(key, options, 5_000); // clock stepped back, recorded
    const result = checkRateLimit(key, options, 6_000); // blocked
    expect(result.allowed).toBe(false);
    // hits are [9000, 5000] (unsorted): the true oldest is t=5_000, which
    // expires at t=15_000 → 9s from now. Using hits[0] would report 13s.
    expect(result.retryAfterSeconds).toBe(9);
  });

  it('supports the operational reset', () => {
    const key = `t:${Math.random()}`;
    const options = { limit: 1, windowMs: 10_000 };
    checkRateLimit(key, options, 1_000);
    expect(checkRateLimit(key, options, 2_000).allowed).toBe(false);
    resetRateLimit(key);
    expect(checkRateLimit(key, options, 3_000).allowed).toBe(true);
  });

  it('a global backstop caps diluted per-IP keys', () => {
    const options = { limit: 2, windowMs: 10_000 };
    for (let i = 0; i < 6; i += 1) {
      // Distinct per-IP keys never trip their own bucket…
      checkRateLimit(`ip:${i}`, options, 1_000 + i);
      // …but the shared global key caps the aggregate: allowed for its
      // first two calls, blocked from the third on.
      const global = checkRateLimit('global', options, 1_000 + i);
      expect(global.allowed).toBe(i < 2);
    }
  });
});

describe('getClientIp', () => {
  function requestWith(
    init: { ip?: string; headers?: Record<string, string> },
  ): { headers: Headers; ip?: string } {
    return { ip: init.ip, headers: new Headers(init.headers) };
  }

  it('prefers the platform-attested ip when present', () => {
    expect(
      getClientIp(
        requestWith({ ip: '203.0.113.9', headers: { 'x-forwarded-for': '6.6.6.6' } }),
      ),
    ).toBe('203.0.113.9');
  });

  it('falls back to x-real-ip, then the first valid x-forwarded-for entry', () => {
    expect(getClientIp(requestWith({ headers: { 'x-real-ip': '198.51.100.4' } }))).toBe(
      '198.51.100.4',
    );
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' } })),
    ).toBe('198.51.100.7');
  });

  it('skips garbage candidates and empty values', () => {
    expect(
      getClientIp(
        requestWith({
          headers: { 'x-forwarded-for': 'garbage, "evil"); DROP TABLE, 192.0.2.3' },
        }),
      ),
    ).toBe('192.0.2.3');
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': '   ' } })),
    ).toBe('unknown');
  });

  it('rejects arbitrary hex strings, out-of-range octets and junk', () => {
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': 'deadbeef' } })),
    ).toBe('unknown');
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': '999.1.1.1' } })),
    ).toBe('unknown');
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': '192.0.2.3;rm-rf' } })),
    ).toBe('unknown');
  });

  it('accepts valid IPv6-shaped values', () => {
    expect(
      getClientIp(requestWith({ headers: { 'x-forwarded-for': '2001:db8::1' } })),
    ).toBe('2001:db8::1');
  });

  it('returns unknown when no usable value exists', () => {
    expect(getClientIp(requestWith({}))).toBe('unknown');
  });
});

describe('staff gate token (HMAC, IP-bound)', () => {
  const IP_A = '198.51.100.7';
  const IP_B = '203.0.113.9';

  it('signs and verifies for the same IP; rejects a different IP', async () => {
    process.env[PIN_ENV] = 'correct-horse-4831';
    const token = await signGateToken(IP_A);
    expect(token).not.toBeNull();
    expect(await verifyGateToken(token, IP_A)).toBe(true);
    // The token is bound to the client that passed the gate.
    expect(await verifyGateToken(token, IP_B)).toBe(false);
  });

  it('rejects tampering', async () => {
    process.env[PIN_ENV] = 'correct-horse-4831';
    const token = await signGateToken(IP_A);
    expect(await verifyGateToken(`${token!.slice(0, -1)}x`, IP_A)).toBe(false);
    const [expiry, signature] = token!.split('.');
    expect(await verifyGateToken(`${Number(expiry) + 999}.${signature}`, IP_A)).toBe(false);
  });

  it('a token minted under a different secret never verifies', async () => {
    process.env[PIN_ENV] = 'correct-horse-4831';
    const token = await signGateToken(IP_A);
    process.env[PIN_ENV] = 'a-different-secret';
    expect(await verifyGateToken(token, IP_A)).toBe(false);
  });

  it('rejects expired tokens and malformed values', async () => {
    process.env[PIN_ENV] = 'correct-horse-4831';
    const expired = await signGateToken(IP_A);
    const [expiry, signature] = expired!.split('.');
    const stale = `${Number(expiry) - 10_000}.${signature}`;
    expect(await verifyGateToken(stale, IP_A)).toBe(false);

    expect(await verifyGateToken(null, IP_A)).toBe(false);
    expect(await verifyGateToken('', IP_A)).toBe(false);
    expect(await verifyGateToken('no-dot', IP_A)).toBe(false);
    expect(await verifyGateToken('notanumber.sig', IP_A)).toBe(false);
  });

  it('fails closed when the PIN secret is unset or below the minimum', async () => {
    expect(await signGateToken(IP_A)).toBeNull();
    expect(await verifyGateToken('123.abc', IP_A)).toBe(false);

    // The verifier enforces the SAME minimum as the issuer: a sub-minimum
    // secret can never mint or accept a token.
    process.env[PIN_ENV] = '12345';
    expect(await signGateToken(IP_A)).toBeNull();
    expect(await verifyGateToken('123.abc', IP_A)).toBe(false);
  });
});

describe('staffLoginPath', () => {
  it('returns the default when unset', () => {
    expect(staffLoginPath()).toBe('/staff-access');
  });

  it('accepts and normalises a valid multi-segment path', () => {
    process.env[PATH_ENV] = '/staff/login/';
    expect(staffLoginPath()).toBe('/staff/login');
  });

  it('rejects paths under /admin and malformed values', () => {
    process.env[PATH_ENV] = '/admin/secret';
    expect(staffLoginPath()).toBe('/staff-access');
    process.env[PATH_ENV] = '/Staff Login';
    expect(staffLoginPath()).toBe('/staff-access');
    process.env[PATH_ENV] = '/staff/../admin';
    expect(staffLoginPath()).toBe('/staff-access');
  });
});
