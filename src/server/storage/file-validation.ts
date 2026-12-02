// Server-side upload validation (AGENTS.md Section 8: "Validate upload type,
// size and file signature server-side").
//
// Pure module: no framework, environment or Supabase imports, so it can be
// unit tested directly. The Storage write lives in ./photo-uploads.ts.
//
// The declared MIME type (`File.type`) comes from the browser and is
// attacker-controlled, so it is only a secondary check. The primary decision
// is the file signature (magic bytes). That is what stops an SVG or an HTML
// document being stored as `image/png` and later served from the public
// vehicle-photos bucket.

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const EMPTY_FILE_MESSAGE = 'That file is empty.';
export const TOO_LARGE_MESSAGE = 'Choose a file smaller than 8 MB.';
export const MISMATCH_MESSAGE =
  'That file is not the type it claims to be. Please upload it again.';

export const UPLOAD_PURPOSES = ['vehicle_photo', 'client_document'] as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

const UNSUPPORTED_MESSAGE: Record<UploadPurpose, string> = {
  vehicle_photo: 'Upload a JPEG, PNG or WebP image.',
  client_document: 'Upload a PDF, JPEG, PNG or WebP file.',
};

export type DetectedFileKind = 'jpeg' | 'png' | 'webp' | 'pdf';

export const MIME_BY_KIND: Record<DetectedFileKind, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
};

export const EXTENSION_BY_KIND: Record<DetectedFileKind, string> = {
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
  pdf: 'pdf',
};

// Client documents accept PDFs (scanned IDs, finance letters); public vehicle
// photography does not, because a PDF cannot be rendered as a card image.
const ALLOWED_KINDS: Record<UploadPurpose, readonly DetectedFileKind[]> = {
  vehicle_photo: ['jpeg', 'png', 'webp'],
  client_document: ['jpeg', 'png', 'webp', 'pdf'],
};

// Browsers occasionally report these aliases for JPEG.
const DECLARED_TYPE_ALIASES: Record<string, DetectedFileKind> = {
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/pjpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((byte, index) => bytes[index] === byte);
}

/**
 * Identify a file from its first bytes. Unknown input returns null rather
 * than guessing from the extension or the browser-supplied MIME type.
 */
export function detectFileKind(head: Uint8Array): DetectedFileKind | null {
  // JPEG: FF D8 FF
  if (startsWith(head, [0xff, 0xd8, 0xff])) return 'jpeg';

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    startsWith(head, [0x52, 0x49, 0x46, 0x46]) &&
    head.length >= 12 &&
    startsWith(head.subarray(8), [0x57, 0x45, 0x42, 0x50])
  ) {
    return 'webp';
  }

  // PDF: "%PDF"
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) return 'pdf';

  return null;
}

export function isUploadPurpose(value: unknown): value is UploadPurpose {
  return (
    typeof value === 'string' &&
    (UPLOAD_PURPOSES as readonly string[]).includes(value)
  );
}

export interface UploadInspection {
  purpose: UploadPurpose;
  byteLength: number;
  /** The first 12+ bytes of the file. */
  head: Uint8Array;
  /** `File.type` as reported by the browser; empty when it omitted the type. */
  declaredType: string;
}

export type UploadValidation =
  | { ok: true; kind: DetectedFileKind }
  | { ok: false; message: string };

/**
 * Validate one upload before a single byte is written to Storage.
 *
 * Order matters for the message the visitor sees: an empty or oversized file
 * is rejected before signatures are inspected, and a declared type that is
 * not on the allow-list is rejected before the signature is trusted.
 */
export function validateUpload({
  purpose,
  byteLength,
  head,
  declaredType,
}: UploadInspection): UploadValidation {
  const unsupported = { ok: false, message: UNSUPPORTED_MESSAGE[purpose] } as const;

  if (byteLength === 0) {
    return { ok: false, message: EMPTY_FILE_MESSAGE };
  }

  if (byteLength > MAX_UPLOAD_BYTES) {
    return { ok: false, message: TOO_LARGE_MESSAGE };
  }

  const declared = declaredType.trim().toLowerCase().split(';')[0] ?? '';
  const declaredKind =
    declared === '' ? null : (DECLARED_TYPE_ALIASES[declared] ?? null);

  if (declared !== '' && declaredKind === null) {
    return unsupported;
  }

  const detected = detectFileKind(head);

  if (detected === null) {
    return unsupported;
  }

  if (declaredKind !== null && declaredKind !== detected) {
    return { ok: false, message: MISMATCH_MESSAGE };
  }

  if (!ALLOWED_KINDS[purpose].includes(detected)) {
    return unsupported;
  }

  return { ok: true, kind: detected };
}
