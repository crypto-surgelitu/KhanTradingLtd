import { z } from 'zod';
import { recordId } from '@/server/validation';

// Contract for the public contact form -> `enquiries` table
// (prisma/schema.prisma). Fields are limited to columns that actually exist:
// the form's free-text "vehicle" and "interest" values have no columns yet and
// are recorded as a schema gap in docs/TASKS.md rather than silently dropped
// into a column that cannot hold them (AGENTS.md Section 2.1).

// Kenyan numbers, the format DESIGN.md Section 1 specifies (+254 7XX XXX XXX).
// Spaces, dashes and parentheses are stripped before the test so the common
// ways people type a number all validate; the normalised value is what gets
// stored.
const KENYAN_PHONE = /^(?:\+254|0)(?:7\d{8}|1\d{8})$/;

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

const messageSchema = z
  .string()
  .trim()
  .min(10, 'Please tell us a little more (at least 10 characters).')
  .max(2000, 'Please use 2000 characters or fewer.');

// The consent checkbox is enforced at the boundary as well as in the UI
// (DESIGN.md Section 4, Kenya Data Protection Act 2019). It is proof that the
// visitor opted in; there is no column to persist it yet, which is recorded in
// docs/TASKS.md.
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

const optionalVehicleIdSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  recordId('Select a valid vehicle.').optional(),
);

// `.strict()`: Zod strips unknown keys by default, so a payload carrying fields
// this schema does not model (the contact form's free-text `vehicle` and
// `interest`) would return `ok: true` while discarding them. Fail loudly
// instead — see `unrecognizedKeysError` in src/server/action-contract.ts.
export const enquiryInputSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    message: messageSchema,
    // The contact form is reached from a vehicle page, which passes the route
    // slug; the action resolves slug or PK (docs/TASKS.md, Phase 4b).
    vehicleId: optionalVehicleIdSchema,
    consent: consentSchema,
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;

export const ENQUIRY_STATUSES = [
  'NEW',
  'CONTACTED',
  'RESOLVED',
  'ARCHIVED',
] as const;

export const enquiryStatusSchema = z.enum(ENQUIRY_STATUSES);

export type EnquiryStatusValue = z.infer<typeof enquiryStatusSchema>;

export const enquiryListParamsSchema = z.object({
  status: enquiryStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type EnquiryListParams = z.infer<typeof enquiryListParamsSchema>;
