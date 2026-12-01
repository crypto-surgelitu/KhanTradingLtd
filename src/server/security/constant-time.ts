import { createHash, timingSafeEqual } from 'node:crypto';

// Constant-time string comparison for short server-side secrets such as
// STAFF_GATE_PIN (Phase 3d auth hardening). Both inputs are hashed first so
// the comparison always runs over two fixed-size (32-byte) digests: a plain
// timingSafeEqual would throw on a length mismatch, leaking the secret's
// length through timing. Hashing first also means no secret material is ever
// held in a comparable buffer beyond the digest.
export function constantTimeEqual(a: string, b: string): boolean {
  const digestA = createHash('sha256').update(a, 'utf8').digest();
  const digestB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(digestA, digestB);
}
