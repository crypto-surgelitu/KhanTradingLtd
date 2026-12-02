import 'server-only';

import { randomUUID } from 'node:crypto';
import { adminClient } from '@/lib/supabase/admin';
import {
  EMPTY_FILE_MESSAGE,
  EXTENSION_BY_KIND,
  MAX_UPLOAD_BYTES,
  MIME_BY_KIND,
  TOO_LARGE_MESSAGE,
  validateUpload,
  type DetectedFileKind,
  type UploadPurpose,
} from './file-validation';

// Storage writes for uploads (AGENTS.md Section 8).
//
// This module is the ONLY place the service role touches Storage: the
// service-role key bypasses RLS, so every caller must already have passed
// checkStaff() in its server action (see src/features/documents/actions.ts).
// Browser-side uploads that should be constrained by the storage policies in
// supabase/migrations are a separate, later path.
//
// Bucket layout mirrors the migration: `vehicle-photos` is public (marketing
// images), `client-documents` is private with short-lived signed URLs.

export const BUCKET_BY_PURPOSE: Record<UploadPurpose, string> = {
  vehicle_photo: 'vehicle-photos',
  client_document: 'client-documents',
};

const SIGNED_URL_TTL_SECONDS = 5 * 60;
const HEAD_BYTES = 16;

export interface StoredUpload {
  bucket: string;
  /** Object path inside the bucket, e.g. `vehicles/2026/12/<uuid>.jpg`. */
  path: string;
  kind: DetectedFileKind;
  /**
   * Public URL for vehicle photography, or a signed URL that expires in
   * 5 minutes for client documents. Null if signing failed after the upload
   * succeeded — the caller can request a fresh URL later.
   */
  url: string | null;
}

export type StoreUploadResult =
  | { ok: true; data: StoredUpload }
  | { ok: false; message: string };

/** Remove one previously uploaded object. Idempotent: a missing key succeeds. */
export async function removeUpload(
  purpose: UploadPurpose,
  path: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await adminClient.storage
    .from(BUCKET_BY_PURPOSE[purpose])
    .remove([path]);

  if (error) {
    return { ok: false, message: 'The file could not be removed. Please try again.' };
  }

  return { ok: true };
}

/**
 * Build the object path server-side. The visitor's filename is never used:
 * it can contain path separators, control characters or personal data, and
 * the bucket should not expose either.
 */
export function objectPath(
  purpose: UploadPurpose,
  kind: DetectedFileKind,
  now: Date = new Date()
): string {
  const folder = purpose === 'vehicle_photo' ? 'vehicles' : 'client-documents';
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');

  return `${folder}/${year}/${month}/${randomUUID()}.${EXTENSION_BY_KIND[kind]}`;
}

function failed(message: string): StoreUploadResult {
  return { ok: false, message };
}

export async function storeUpload(
  purpose: UploadPurpose,
  file: File
): Promise<StoreUploadResult> {
  // Check the size before reading the file into memory: `arrayBuffer()` on an
  // oversized upload is exactly the memory pressure the limit exists to stop.
  if (file.size === 0) {
    return failed(EMPTY_FILE_MESSAGE);
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return failed(TOO_LARGE_MESSAGE);
  }

  const buffer = await file.arrayBuffer();
  const head = new Uint8Array(buffer.slice(0, HEAD_BYTES));

  const inspection = validateUpload({
    purpose,
    byteLength: buffer.byteLength,
    head,
    declaredType: file.type,
  });

  if (!inspection.ok) {
    return failed(inspection.message);
  }

  const bucket = BUCKET_BY_PURPOSE[purpose];
  const path = objectPath(purpose, inspection.kind);

  const { error } = await adminClient.storage.from(bucket).upload(path, buffer, {
    contentType: MIME_BY_KIND[inspection.kind],
    // Public photography is immutable and cacheable; client documents must
    // not sit in any shared cache.
    cacheControl: purpose === 'vehicle_photo' ? '3600' : '0',
    upsert: false,
  });

  if (error) {
    // Not logged: the Supabase error can echo the request path and the file
    // metadata, which belongs to the client (AGENTS.md Section 8, never write
    // personal data to logs).
    return failed('The file could not be uploaded. Please try again.');
  }

  if (purpose === 'vehicle_photo') {
    const { data } = adminClient.storage.from(bucket).getPublicUrl(path);
    return { ok: true, data: { bucket, path, kind: inspection.kind, url: data.publicUrl } };
  }

  const { data, error: signingError } = await adminClient.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  return {
    ok: true,
    data: {
      bucket,
      path,
      kind: inspection.kind,
      url: signingError ? null : data.signedUrl,
    },
  };
}
