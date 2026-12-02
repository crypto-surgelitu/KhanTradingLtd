import { z } from 'zod';
import { recordId } from '@/server/validation';

// Contract for the viewing / test-drive form -> `bookings`
// (prisma/schema.prisma). Two differences from DESIGN.md Screen 6C are
// deliberate and recorded in docs/TASKS.md rather than worked around here:
//  * the table has no session-type column, so "viewing" vs "test drive" is not
//    persisted yet;
//  * `customerEmail` is NOT NULL, while the design treats email as optional.
//    The schema requires it so the database constraint is never the thing that
//    rejects a visitor at the last step.

const KENYAN_PHONE = /^(?:\+254|0)(?:7\d{8}|1\d{8})$/;

const BOOKING_WINDOW_DAYS = 90;

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Please enter your full name.')
  .max(120, 'Please use 120 characters or fewer.');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254, 'Please use 254 characters or fewer.');

const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Please enter a phone number.')
  .max(20, 'Please enter a valid phone number.')
  .transform((value) => value.replace(/[\s()-]/g, ''))
  .refine(
    (value) => KENYAN_PHONE.test(value),
    'Enter a valid phone number, for example +254 7XX XXX XXX.',
  );

const notesSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().max(1000, 'Please use 1000 characters or fewer.').optional(),
);

// The booking form picks a day and a slot; the frontend combines them into one
// offset-aware ISO string (for example 2026-12-05T10:00:00+03:00) before
// calling the action. A past or absurdly distant date is rejected here rather
// than being written and discovered later.
const dateSchema = z
  .string()
  .datetime({ offset: true, message: 'Choose a valid date and time.' })
  .transform((value) => new Date(value))
  .refine((value) => value.getTime() > Date.now(), {
    message: 'Choose a date and time in the future.',
  })
  .refine(
    (value) =>
      value.getTime() <=
      Date.now() + BOOKING_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    { message: `Choose a date within the next ${BOOKING_WINDOW_DAYS} days.` },
  );

const consentSchema = z.preprocess(
  (value) => (value === 'on' || value === 'true' ? true : value),
  z.boolean().refine((value) => value === true, {
    message: 'Please accept the Privacy Policy to continue.',
  }),
);

// Cloudflare Turnstile token (AGENTS.md Section 8). Optional in the type
// because the widget ships in Phase 5b: whether a token is actually required
// is decided at runtime by src/server/security/turnstile-guard.ts, based on
// whether TURNSTILE_SECRET_KEY is configured. The widget emits
// `cf-turnstile-response`; the caller maps it to this key explicitly, because
// this schema is `.strict()` and would reject the raw widget field name.
const turnstileTokenSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z
    .string()
    .trim()
    .max(4096, 'Please refresh the page and try again.')
    .optional(),
);

// `.strict()`: the form's `session_type` (viewing | test drive) has no column.
// Silently dropping it would confirm a test drive the showroom never learns
// about, so the caller must omit it explicitly.
export const bookingInputSchema = z
  .object({
    // Either the primary key (`veh_001`) or the slug the route carries
    // (`/vehicles/[id]/book`). The action resolves both to the real PK before
    // writing — see docs/TASKS.md, Phase 4b NEEDS-BACKEND.
    vehicleId: recordId('Select a valid vehicle.'),
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    date: dateSchema,
    notes: notesSchema,
    consent: consentSchema,
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export type BookingInput = z.infer<typeof bookingInputSchema>;

export const BOOKING_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
] as const;

export const bookingStatusSchema = z.enum(BOOKING_STATUSES);

export type BookingStatusValue = z.infer<typeof bookingStatusSchema>;

export const bookingListParamsSchema = z.object({
  status: bookingStatusSchema.optional(),
  vehicleId: recordId().optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type BookingListParams = z.infer<typeof bookingListParamsSchema>;
