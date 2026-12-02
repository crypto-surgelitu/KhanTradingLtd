import { z } from 'zod';

/**
 * Primary keys in this database are opaque strings.
 *
 * `Vehicle.id` is declared `String @id @default(cuid())`, but the default only
 * applies to rows the application creates. The catalogue rows currently in the
 * database use ids such as `veh_001` (verified by query — and note that
 * `supabase/migrations/` and `supabase/seed.sql` are both empty, so those rows
 * are not reproducible from the repo). Validating a cuid at the boundary
 * therefore rejected every existing vehicle: `z.string().cuid().safeParse(
 * 'veh_001')` fails, which made every booking impossible and vehicle-linked
 * enquiries unsubmittable.
 *
 * Validate the shape the column actually stores (a bounded, safe character
 * set) and let the foreign-key existence check do the real work.
 */
const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function recordId(message = 'Select a valid record.'): z.ZodString {
  return z.string().trim().regex(RECORD_ID_PATTERN, message);
}
