import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
} from './action-contract';
import { isRecordNotFoundError } from './prisma-errors';
import { recordId } from './validation';

// Regression tests for the Phase 4a lead-capture layer. These live under
// src/server because there is no Vitest alias configuration, so a test cannot
// import a feature schema that uses the `@/` alias. The helpers below are the
// ones the feature schemas and actions actually delegate to.

describe('recordId', () => {
  it('accepts the id format currently in the database', () => {
    // The bug this guards: Vehicle.id is `@default(cuid())`, but the catalogue
    // rows in the live database are veh_001..veh_025. Validating a cuid
    // rejected every existing vehicle, which made every booking impossible.
    expect(recordId().safeParse('veh_001').success).toBe(true);
    expect(recordId().safeParse('veh_025').success).toBe(true);
  });

  it('accepts the cuid format Prisma generates for new rows', () => {
    expect(recordId().safeParse('clx1234567890abcdefghijk').success).toBe(true);
  });

  it('rejects values that are not safe path/record characters', () => {
    for (const value of ['../../etc/passwd', 'veh 001', 'veh_001;drop', '', "veh'1"]) {
      expect(recordId().safeParse(value).success).toBe(false);
    }
  });

  it('rejects an over-long id', () => {
    expect(recordId().safeParse('a'.repeat(65)).success).toBe(false);
  });

  it('uses the caller-supplied message', () => {
    const result = recordId('Select a valid vehicle.').safeParse('bad id');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Select a valid vehicle.');
    }
  });
});

describe('toFieldErrors', () => {
  it('drops keys that passed validation', () => {
    expect(
      toFieldErrors({ name: ['Required'], email: undefined, phone: [] }),
    ).toEqual({ name: ['Required'] });
  });
});

describe('toActionInput', () => {
  it('passes a plain object through unchanged', () => {
    const input = { name: 'A' };
    expect(toActionInput(input)).toBe(input);
  });

  it('converts FormData to a plain object', () => {
    const form = new FormData();
    form.set('name', 'Grace');
    form.set('consent', 'on');

    expect(toActionInput(form)).toEqual({ name: 'Grace', consent: 'on' });
  });

  it('drops Next.js $ACTION_* bookkeeping fields', () => {
    // A progressively-enhanced `<form action={serverAction}>` posts these. They
    // are transport metadata, so a `.strict()` schema must not see them.
    const form = new FormData();
    form.set('name', 'Grace');
    form.set('$ACTION_REF_1', '');
    form.set('$ACTION_1:0', '{"id":"afbe"}');

    expect(toActionInput(form)).toEqual({ name: 'Grace' });
  });
});

describe('unrecognizedKeysError', () => {
  it('rejects a payload carrying fields the schema does not model', () => {
    // The bug this guards: Zod strips unknown keys by default, so the sell form
    // returned ok:true while discarding expected_price and photos.
    const result = z
      .object({ name: z.string() })
      .strict()
      .safeParse({ name: 'Grace', expected_price: 2500000 });

    expect(result.success).toBe(false);
    if (!result.success) {
      const error = unrecognizedKeysError(result.error.issues);
      expect(error?.code).toBe('VALIDATION');
      expect(error?.message).toContain('expected_price');
    }
  });

  it('returns null for ordinary validation failures', () => {
    const result = z
      .object({ name: z.string().min(2) })
      .strict()
      .safeParse({ name: 'A' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(unrecognizedKeysError(result.error.issues)).toBeNull();
    }
  });

  it('caps how many keys and characters it echoes back', () => {
    const payload: Record<string, string> = { name: 'Grace' };
    for (let index = 0; index < 40; index += 1) {
      payload[`field_${index}_${'x'.repeat(80)}`] = 'y';
    }

    const result = z
      .object({ name: z.string() })
      .strict()
      .safeParse(payload);

    expect(result.success).toBe(false);
    if (!result.success) {
      const message = unrecognizedKeysError(result.error.issues)?.message ?? '';
      expect(message.length).toBeLessThan(400);
      expect(message).toContain('field_0_');
      expect(message).not.toContain('field_5_');
    }
  });
});

describe('isRecordNotFoundError', () => {
  it('detects Prisma P2025', () => {
    expect(isRecordNotFoundError({ code: 'P2025' })).toBe(true);
  });

  it('does not treat other failures as a missing record', () => {
    // The bug this guards: every failure used to be reported to staff as
    // "no longer exists", including dropped connections.
    expect(isRecordNotFoundError({ code: 'P1001' })).toBe(false);
    expect(isRecordNotFoundError(new Error('connection lost'))).toBe(false);
    expect(isRecordNotFoundError(null)).toBe(false);
    expect(isRecordNotFoundError('P2025')).toBe(false);
  });
});
