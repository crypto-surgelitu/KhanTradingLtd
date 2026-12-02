/**
 * Prisma error helpers.
 *
 * Status updates previously mapped every failure to NOT_FOUND, so a dropped
 * connection or a constraint violation told the operator the record had
 * vanished. Distinguish "the row is not there" from "something went wrong".
 */

const RECORD_NOT_FOUND_CODE = 'P2025';

export function isRecordNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;

  return (error as { code?: unknown }).code === RECORD_NOT_FOUND_CODE;
}
