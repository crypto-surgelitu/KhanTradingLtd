import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILE_MESSAGE,
  MAX_UPLOAD_BYTES,
  MISMATCH_MESSAGE,
  TOO_LARGE_MESSAGE,
  detectFileKind,
  validateUpload,
} from './file-validation';

// Signatures as they arrive from the browser, truncated to the bytes the
// detector reads.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
// An SVG is XML text: it must never be accepted, because it can carry script
// and would be served from the public bucket with an image/ content type.
const SVG = new Uint8Array([
  0x3c, 0x73, 0x76, 0x67, 0x20, 0x78, 0x6d, 0x6c, 0x6e, 0x73,
]);

describe('detectFileKind', () => {
  it('identifies the accepted formats from their magic bytes', () => {
    expect(detectFileKind(JPEG)).toBe('jpeg');
    expect(detectFileKind(PNG)).toBe('png');
    expect(detectFileKind(WEBP)).toBe('webp');
    expect(detectFileKind(PDF)).toBe('pdf');
  });

  it('returns null for anything else', () => {
    expect(detectFileKind(SVG)).toBeNull();
    expect(detectFileKind(new Uint8Array([0x00, 0x01, 0x02]))).toBeNull();
    expect(detectFileKind(new Uint8Array())).toBeNull();
  });

  it('requires the WEBP marker, not just a RIFF container', () => {
    const riffWave = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);
    expect(detectFileKind(riffWave)).toBeNull();
  });
});

describe('validateUpload', () => {
  it('accepts a JPEG as vehicle photography', () => {
    const result = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: 2048,
      head: JPEG,
      declaredType: 'image/jpeg',
    });

    expect(result).toEqual({ ok: true, kind: 'jpeg' });
  });

  it('accepts a PDF as a client document but not as vehicle photography', () => {
    expect(
      validateUpload({
        purpose: 'client_document',
        byteLength: 2048,
        head: PDF,
        declaredType: 'application/pdf',
      })
    ).toEqual({ ok: true, kind: 'pdf' });

    const asPhoto = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: 2048,
      head: PDF,
      declaredType: 'application/pdf',
    });

    expect(asPhoto.ok).toBe(false);
  });

  it('rejects an SVG even when the browser claims it is a PNG', () => {
    const result = validateUpload({
      purpose: 'client_document',
      byteLength: 512,
      head: SVG,
      declaredType: 'image/png',
    });

    expect(result.ok).toBe(false);
  });

  it('rejects an empty file', () => {
    const result = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: 0,
      head: new Uint8Array(),
      declaredType: '',
    });

    expect(result).toEqual({ ok: false, message: EMPTY_FILE_MESSAGE });
  });

  it('rejects a file over the 8 MB limit before inspecting it', () => {
    const result = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: MAX_UPLOAD_BYTES + 1,
      head: JPEG,
      declaredType: 'image/jpeg',
    });

    expect(result).toEqual({ ok: false, message: TOO_LARGE_MESSAGE });
  });

  it('accepts exactly the 8 MB limit', () => {
    const result = validateUpload({
      purpose: 'client_document',
      byteLength: MAX_UPLOAD_BYTES,
      head: PDF,
      declaredType: 'application/pdf',
    });

    expect(result.ok).toBe(true);
  });

  it('rejects a declared type that contradicts the file signature', () => {
    const result = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: 1024,
      head: JPEG,
      declaredType: 'image/png',
    });

    expect(result).toEqual({ ok: false, message: MISMATCH_MESSAGE });
  });

  it('rejects a declared type outside the allow-list', () => {
    const result = validateUpload({
      purpose: 'client_document',
      byteLength: 1024,
      head: PDF,
      declaredType: 'application/msword',
    });

    expect(result.ok).toBe(false);
  });

  it('accepts a missing browser-supplied type when the signature is valid', () => {
    const result = validateUpload({
      purpose: 'vehicle_photo',
      byteLength: 1024,
      head: WEBP,
      declaredType: '',
    });

    expect(result).toEqual({ ok: true, kind: 'webp' });
  });
});
