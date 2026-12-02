import { describe, expect, it, vi } from 'vitest';
import {
  TURNSTILE_VERIFY_URL,
  verifyTurnstileResponse,
  type FetchLike,
} from './turnstile';

// Phase 5a: the public forms are only as protected as this function. It is a
// pure module (no env, no Next.js) precisely so these cases can run without a
// Cloudflare account.

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function captureFetch(response: Response | (() => Promise<Response>)) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl: FetchLike = (url, init) => {
    calls.push({ url, init });
    return typeof response === 'function' ? response() : Promise.resolve(response);
  };
  return { calls, fetchImpl };
}

describe('verifyTurnstileResponse', () => {
  it('rejects a missing token without calling Cloudflare', async () => {
    const { calls, fetchImpl } = captureFetch(jsonResponse({ success: true }));

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: undefined,
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'missing-token' });
    expect(calls).toHaveLength(0);
  });

  it('rejects a blank token without calling Cloudflare', async () => {
    const { calls, fetchImpl } = captureFetch(jsonResponse({ success: true }));

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: '   ',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'missing-token' });
    expect(calls).toHaveLength(0);
  });

  it('treats an empty secret as unavailable rather than valid', async () => {
    const { calls, fetchImpl } = captureFetch(jsonResponse({ success: true }));

    const result = await verifyTurnstileResponse({
      secret: '   ',
      token: 'token',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'unavailable' });
    expect(calls).toHaveLength(0);
  });

  it('accepts a token Cloudflare marks as successful', async () => {
    const { calls, fetchImpl } = captureFetch(
      jsonResponse({ success: true, 'error-codes': [] })
    );

    const result = await verifyTurnstileResponse({
      secret: 'server-secret',
      token: 'token-value',
      remoteIp: '196.201.214.10',
      fetchImpl,
    });

    expect(result).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(TURNSTILE_VERIFY_URL);
    expect(calls[0].init?.method).toBe('POST');

    const sent = new URLSearchParams(String(calls[0].init?.body));
    expect(sent.get('secret')).toBe('server-secret');
    expect(sent.get('response')).toBe('token-value');
    expect(sent.get('remoteip')).toBe('196.201.214.10');
  });

  it('does not send a placeholder IP that Cloudflare would reject', async () => {
    const { calls, fetchImpl } = captureFetch(jsonResponse({ success: true }));

    await verifyTurnstileResponse({
      secret: 'secret',
      token: 'token',
      remoteIp: 'unknown',
      fetchImpl,
    });

    const sent = new URLSearchParams(String(calls[0].init?.body));
    expect(sent.has('remoteip')).toBe(false);
  });

  it('rejects when Cloudflare answers success: false', async () => {
    const { fetchImpl } = captureFetch(
      jsonResponse({ success: false, 'error-codes': ['invalid-input-response'] })
    );

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: 'expired-token',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'rejected' });
  });

  it('rejects a 200 response that only looks successful', async () => {
    const { fetchImpl } = captureFetch(jsonResponse({ success: 'true' }));

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: 'token',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'rejected' });
  });

  it('reports Cloudflare being down as unavailable, not as a rejected visitor', async () => {
    const { fetchImpl } = captureFetch(jsonResponse({}, 503));

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: 'token',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('reports a network failure as unavailable', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('ECONNRESET');
    });

    const result = await verifyTurnstileResponse({
      secret: 'secret',
      token: 'token',
      fetchImpl,
    });

    expect(result).toEqual({ ok: false, reason: 'unavailable' });
  });
});
