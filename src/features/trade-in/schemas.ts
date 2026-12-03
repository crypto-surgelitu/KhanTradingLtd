import { z } from 'zod';

// Contract for the public "Sell or Trade In" form -> `sell_submissions`
// (prisma/schema.prisma). The form collects more than the table can hold
// (transmission, fuel, condition, logbook status, expected price, photos,
// contact method); those gaps are listed in docs/TASKS.md rather than being
// invented as columns here (AGENTS.md Section 2.1).

const KENYAN_PHONE = /^(?:\+254|0)(?:7\d{8}|1\d{8})$/;

const CURRENT_YEAR = new Date().getFullYear();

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

const makeSchema = z
  .string()
  .trim()
  .min(2, 'Please enter the make.')
  .max(60, 'Please use 60 characters or fewer.');

const modelSchema = z
  .string()
  .trim()
  .min(1, 'Please enter the model.')
  .max(80, 'Please use 80 characters or fewer.');

const optionalInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (value) => {
      if (typeof value !== 'string') return value;
      // The shipped form's mileage placeholder is "44,500", so thousands
      // separators must be stripped rather than surfacing Zod's raw
      // "Expected number, received nan" to a visitor.
      const cleaned = value.replace(/[,\s]/g, '');
      return cleaned === '' ? undefined : cleaned;
    },
    z.coerce
      .number({ invalid_type_error: message })
      .int(message)
      .min(min, message)
      .max(max, message)
      .optional(),
  );

const yearSchema = optionalInt(
  1950,
  CURRENT_YEAR + 1,
  `Enter a year between 1950 and ${CURRENT_YEAR + 1}.`,
);

const mileageSchema = optionalInt(
  0,
  1_000_000,
  'Enter the mileage in kilometres (0 or more).',
);

const descriptionSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().max(2000, 'Please use 2000 characters or fewer.').optional(),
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

// `.strict()` is load-bearing here: the sell form submits intent_type,
// trade_target, transmission, fuel, condition, logbook_status, expected_price
// and contact_method, none of which have columns. Zod strips unknown keys by
// default, so a permissive schema would confirm the submission while
// discarding the seller's asking price. Reject instead. Photos DO have a
// column now (`photos String[]`, Phase 2): the browser uploads them directly
// to the private `trade-in-photos` bucket and submits the resulting URLs as
// `photoUrls` — no file objects, Base64 or Blobs cross this boundary.
const photoUrlsSchema = z
  .array(
    z
      .string()
      .trim()
      .url('Enter a valid photo URL.')
      .max(2048, 'That photo URL is too long.'),
  )
  .max(5, 'Please upload 5 photos or fewer.')
  .default([]);

export const sellSubmissionInputSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    vehicleMake: makeSchema,
    vehicleModel: modelSchema,
    vehicleYear: yearSchema,
    mileage: mileageSchema,
    description: descriptionSchema,
    photoUrls: photoUrlsSchema,
    consent: consentSchema,
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export type SellSubmissionInput = z.infer<typeof sellSubmissionInputSchema>;

export const SELL_STATUSES = [
  'NEW',
  'REVIEWING',
  'OFFER_MADE',
  'ACCEPTED',
  'REJECTED',
] as const;

export const sellStatusSchema = z.enum(SELL_STATUSES);

export type SellStatusValue = z.infer<typeof sellStatusSchema>;

export const sellListParamsSchema = z.object({
  status: sellStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type SellListParams = z.infer<typeof sellListParamsSchema>;
