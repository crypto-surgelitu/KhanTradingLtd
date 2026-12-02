'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import type { ActionResult } from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';
import { storeUpload, removeUpload, type StoredUpload } from '@/server/storage/photo-uploads';

// Staff upload entry point for files this repository owns (AGENTS.md Section
// 8). Two destinations, chosen explicitly by the caller:
//
//   purpose: 'vehicle_photo'    -> public `vehicle-photos` bucket
//   purpose: 'client_document'  -> private `client-documents` bucket,
//                                  returned as a 5-minute signed URL
//
// The purpose is REQUIRED rather than defaulted: defaulting to the public
// bucket would publish whatever the caller forgot to label, and client
// documents (ID, KRA PIN, finance letters) must never land there.
//
// No UI is wired yet — Phase 5b adds the file input and the progress state
// (docs/TASKS.md). The contract below is what that form calls.

// Per-user, not per-IP: staff share one office connection, so an IP bucket
// would either block the whole team or be uselessly loose.
const UPLOAD_LIMIT = { limit: 30, windowMs: 60 * 1000 };
const RATE_LIMITED_MESSAGE =
  'Too many uploads. Please wait a moment and try again.';

const purposeSchema = z.enum(['vehicle_photo', 'client_document']);

// Only paths this action generated are deletable:
// `vehicles|client-documents/YYYY/MM/<uuid>.<ext>`. This rejects traversal,
// arbitrary objects in the bucket and cross-bucket deletes, so the delete
// action cannot be turned into a general Storage key destroyer.
const UPLOAD_PATH_PATTERN =
  /^(?:vehicles|client-documents)\/\d{4}\/(?:0[1-9]|1[0-2])\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|pdf)$/;

const PATH_PREFIX_BY_PURPOSE = {
  vehicle_photo: 'vehicles/',
  client_document: 'client-documents/',
} as const;

const purposeMessage = 'Choose where this file belongs.';
const fileMessage = 'Choose a file to upload.';
const FILE_NOT_FOUND_MESSAGE = 'That file could not be found.';

interface UploadPayload {
  file: unknown;
  purpose: unknown;
}

/**
 * Accept both call styles the other actions accept: a `FormData` from a
 * `<form action>` and a plain object from a typed client leaf. Only the keys
 * each action declares are read; unknown keys are ignored here (the file and
 * path shapes are validated explicitly below).
 */
function readFields(input: unknown): Record<string, unknown> {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    return Object.fromEntries(Array.from(input.entries()));
  }

  if (typeof input === 'object' && input !== null) {
    return input as Record<string, unknown>;
  }

  return {};
}

function readUploadPayload(input: unknown): UploadPayload {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    return { file: input.get('file'), purpose: input.get('purpose') };
  }

  const fields = readFields(input);

  return { file: fields.file, purpose: fields.purpose };
}

function isFile(value: unknown): value is File {
  return typeof File !== 'undefined' && value instanceof File;
}

export async function uploadPhoto(
  input: unknown
): Promise<ActionResult<StoredUpload>> {
  // Server-side auth every time: middleware is never the only gate
  // (AGENTS.md Section 8).
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const ip = getClientIp({ headers: headers() });

  if (!checkRateLimit(`upload:${staff.userId}:${ip}`, UPLOAD_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  const payload = readUploadPayload(input);
  const purpose = purposeSchema.safeParse(payload.purpose);

  if (!purpose.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: purposeMessage,
        fieldErrors: { purpose: [purposeMessage] },
      },
    };
  }

  if (!isFile(payload.file)) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: fileMessage,
        fieldErrors: { file: [fileMessage] },
      },
    };
  }

  const stored = await storeUpload(purpose.data, payload.file);

  if (!stored.ok) {
    // Size, signature and type messages are user-safe and specific.
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: stored.message,
        fieldErrors: { file: [stored.message] },
      },
    };
  }

  return { ok: true, data: stored.data };
}

/**
 * Staff: remove a file previously stored by `uploadPhoto`.
 *
 * This exists because a mis-upload into the public `vehicle-photos` bucket
 * would otherwise be permanent and indexable. There is still no audit trail
 * (no `audit_log` table exists), which is recorded as an open HIGH in
 * docs/TASKS.md.
 */
export async function deletePhoto(
  input: unknown
): Promise<ActionResult<{ path: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  if (!checkRateLimit(`upload:${staff.userId}:delete`, UPLOAD_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RATE_LIMITED_MESSAGE },
    };
  }

  const fields = readFields(input);
  const purpose = purposeSchema.safeParse(fields.purpose);
  const path = fields.path;

  if (
    !purpose.success ||
    typeof path !== 'string' ||
    !UPLOAD_PATH_PATTERN.test(path)
  ) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: FILE_NOT_FOUND_MESSAGE,
        fieldErrors: { path: [FILE_NOT_FOUND_MESSAGE] },
      },
    };
  }

  if (!path.startsWith(PATH_PREFIX_BY_PURPOSE[purpose.data])) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: FILE_NOT_FOUND_MESSAGE,
        fieldErrors: { path: [FILE_NOT_FOUND_MESSAGE] },
      },
    };
  }

  const removed = await removeUpload(purpose.data, path);

  if (!removed.ok) {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: removed.message,
        fieldErrors: { path: [removed.message] },
      },
    };
  }

  return { ok: true, data: { path } };
}
