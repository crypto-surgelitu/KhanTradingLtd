import { z } from 'zod';

// Contract for the admin customer write actions -> `customers`
// (prisma/schema.prisma). Customer rows hold personal data (name, phone,
// email, KRA PIN), so inputs are validated at the boundary and every write is
// staff-gated in the actions (AGENTS.md Section 8, Kenya DPA 2019).

const KENYAN_PHONE = /^(?:\+254|0)(?:7\d{8}|1\d{8})$/;

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Please enter the full name.')
  .max(120, 'Please use 120 characters or fewer.');

const emailSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(254, 'Please use 254 characters or fewer.')
    .optional(),
);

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

// KRA PIN: a letter, 8–10 digits, then a letter (e.g. A009842155Z).
const kraPinSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]\d{8,10}[A-Z]$/, 'Enter a valid KRA PIN, for example A009842155Z.')
    .optional(),
);

const tagSchema = z
  .string()
  .trim()
  .min(1, 'Tags cannot be empty.')
  .max(50, 'Please use 50 characters or fewer per tag.');

export const CUSTOMER_SOURCES = [
  'WEBSITE',
  'SHOWROOM',
  'REFERRAL',
  'WHATSAPP',
  'SOURCING',
] as const;

export const NOTIFICATION_CHANNELS = ['SMS', 'WHATSAPP', 'EMAIL'] as const;

export const createCustomerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    kraPin: kraPinSchema,
    vip: z.boolean().default(false),
    source: z.enum(CUSTOMER_SOURCES).optional(),
    notificationPrefs: z
      .array(z.enum(NOTIFICATION_CHANNELS))
      .max(10, 'Please choose 10 channels or fewer.')
      .default([]),
    tags: z
      .array(tagSchema)
      .max(20, 'Please use 20 tags or fewer.')
      .default([]),
  })
  .strict();

// Every field is optional, but at least one must be provided so an empty
// update cannot silently succeed. Defaults from the create schema do not
// apply here: an omitted field is left unchanged.
export const updateCustomerSchema = createCustomerSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });
