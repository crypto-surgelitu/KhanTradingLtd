// The typed result contract shared by every server action and admin query
// (AGENTS.md Section 7): `{ ok: true, data } | { ok: false, error }`.
//
// `message` is always safe to render. Internal error text, stack traces and
// database detail stay server-side: callers map failures to a generic code and
// copy, never to `error.message` from Prisma or Supabase.

import type { ZodIssue } from 'zod';

export type ActionErrorCode =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL';

export interface ActionError {
  code: ActionErrorCode;
  message: string;
  /** Per-field messages for form rendering, keyed by the input field name. */
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };

/**
 * Zod's `flatten().fieldErrors` keeps an `undefined` entry for every key that
 * passed validation. Strip those so the value crossing the wire is a plain
 * `Record<string, string[]>`.
 */
export function toFieldErrors(
  fieldErrors: Record<string, string[] | undefined>,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (messages && messages.length > 0) {
      result[field] = messages;
    }
  }

  return result;
}

/**
 * The input schemas are `.strict()`, so a payload carrying keys the schema does
 * not model is rejected instead of being silently stripped. Zod strips unknown
 * keys by default, which would return `ok: true` while discarding the visitor's
 * answers (a seller's asking price, an uploaded photo) — the business would
 * receive a confirmation with the data missing.
 *
 * Zod reports this at the object level, so `flatten().fieldErrors` is empty and
 * the generic "check the highlighted fields" copy would point at nothing.
 * Build an explicit error instead. The key names are form field names, not
 * personal data, and React escapes them; they are capped so an oversized
 * payload cannot inflate the response.
 */
export function unrecognizedKeysError(
  issues: readonly ZodIssue[],
): ActionError | null {
  const keys = issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys' ? issue.keys : [],
  );

  if (keys.length === 0) {
    return null;
  }

  const shown = keys
    .slice(0, 5)
    .map((key) => key.slice(0, 40))
    .join(', ');

  return {
    code: 'VALIDATION',
    message: `This form sent fields that cannot be stored yet (${shown}). Please refresh the page and try again.`,
  };
}

/**
 * Server actions can be invoked either with a plain object (client leaves that
 * already hold typed state) or as a `<form action>` (which delivers FormData).
 * Normalise both to a plain object so one Zod schema covers both call styles.
 * Repeated keys collapse to the last value, which matches how these forms use
 * single-value fields.
 *
 * Next.js injects its own `$ACTION_*` bookkeeping fields into the FormData of a
 * progressively-enhanced `<form action={serverAction}>`. They are transport
 * metadata, not user input, so drop them — otherwise a `.strict()` schema would
 * reject every no-JS submission.
 */
export function toActionInput(input: unknown): unknown {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    return Object.fromEntries(
      Array.from(input.entries()).filter(([key]) => !key.startsWith('$ACTION_')),
    );
  }

  return input;
}
