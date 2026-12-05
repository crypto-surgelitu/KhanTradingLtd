import { z } from 'zod';

import { recordId } from '@/server/validation';

// Contracts for the admin write actions -> `vehicles` and `shipments`
// (prisma/schema.prisma). The enum values mirror the database enums exactly
// (FuelType, Transmission, BodyType, VehicleStatus) as literal tuples rather
// than imports from @prisma/client, so this contract stays safe to import from
// a client component — importing @prisma/client there would pull the ORM into
// the browser bundle.
//
// The object is `.strict()`: a payload carrying fields the action cannot store
// is rejected instead of silently stripped (src/server/action-contract.ts).

export const FUEL_TYPES = [
  'PETROL',
  'DIESEL',
  'HYBRID',
  'ELECTRIC',
  'LPG',
] as const;

export const TRANSMISSIONS = ['MANUAL', 'AUTOMATIC', 'SEMI_AUTO'] as const;

export const BODY_TYPES = [
  'SUV',
  'SEDAN',
  'HATCHBACK',
  'PICKUP',
  'VAN',
  'LUXURY',
  'COUPE',
  'WAGON',
] as const;

export const VEHICLE_STATUSES = [
  'AVAILABLE',
  'RESERVED',
  'SOLD',
  'PENDING',
] as const;

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

// `price` is numeric(14,2) in the database (never a float, AGENTS.md Section
// 8). Accept numbers or stringified numbers and strip thousands separators,
// matching the convention used by the deals contract.
const optionalPrice = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value;
    const cleaned = value.replace(/[,\s]/g, '');
    return cleaned === '' ? undefined : cleaned;
  },
  z.coerce
    .number({ invalid_type_error: 'Enter a valid price (0 or more).' })
    .finite('Enter a valid price (0 or more).')
    .nonnegative('Enter a valid price (0 or more).')
    .max(999_999_999_999, 'Enter a valid price (0 or more).')
    .optional(),
);

const optionalMileage = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value;
    const cleaned = value.replace(/[,\s]/g, '');
    return cleaned === '' ? undefined : cleaned;
  },
  z.coerce
    .number({ invalid_type_error: 'Enter a valid mileage (0 or more).' })
    .int('Enter mileage in whole kilometres.')
    .nonnegative('Enter a valid mileage (0 or more).')
    .max(2_000_000, 'Enter a valid mileage (0 or more).')
    .optional(),
);

// Small optional counts (seats, doors). Accepts numbers or stringified
// numbers from a form; an empty value or `null` means "not recorded" rather
// than 0.
const optionalCount = (min: number, max: number, message: string) =>
  z.preprocess(
    (value) => {
      if (value === null) return undefined;
      if (typeof value !== 'string') return value;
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

const optionalText = (max: number, message: string) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(max, message).optional(),
  );

// Optional calendar date (for example a shipment ETA). A form sends either an
// empty value or a `YYYY-MM-DD` string, and both `''` and `null` mean "no
// date" rather than an error. `null` must be mapped explicitly: `z.coerce`
// would otherwise do `new Date(null)` and silently store 1 January 1970.
// Zod's date type rejects `Invalid Date`, so no extra refine is needed.
const optionalDate = (message: string) =>
  z.preprocess(
    (value) => {
      if (value === null) return undefined;
      if (typeof value === 'string' && value.trim() === '') return undefined;
      return value;
    },
    z.coerce.date({ invalid_type_error: message }).optional(),
  );

// Money columns are numeric(14,2) (AGENTS.md Section 8). Accept a number or a
// stringified number, require at most two decimal places, and return a
// canonical 2dp STRING so the value never reaches the column through a
// JavaScript float. A number with more than two decimals is rejected rather
// than silently rounded.
const MONEY_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;

const moneyInput = (value: unknown): unknown => {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return value;
    if (Math.round(value * 100) / 100 !== value) return value;
    return value.toFixed(2);
  }
  if (typeof value === 'string') return value.replace(/[,\s]/g, '');
  return value;
};

const toMoneyString = (value: string): string => {
  const [whole, fraction = ''] = value.split('.');
  return `${whole}.${(fraction + '00').slice(0, 2)}`;
};

const requiredMoney = (message: string) =>
  z.preprocess(
    moneyInput,
    z
      .string({ required_error: message, invalid_type_error: message })
      .regex(MONEY_PATTERN, message)
      .transform(toMoneyString),
  );

const optionalMoney = (message: string) =>
  z.preprocess(
    (value) => {
      if (value === null) return undefined;
      if (typeof value === 'string' && value.trim() === '') return undefined;
      return moneyInput(value);
    },
    z
      .string({ invalid_type_error: message })
      .regex(MONEY_PATTERN, message)
      .transform(toMoneyString)
      .optional(),
  );

// A calendar date with no time component (`YYYY-MM-DD`). `''` and `null` mean
// "no date". The `toISOString` round-trip rejects impossible dates such as
// 2026-02-31, which `Date.parse` would silently roll into March.
const isRealIsoDate = (value: string): boolean => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const optionalIsoDate = (message: string) =>
  z.preprocess(
    (value) => {
      if (value === null) return undefined;
      if (typeof value !== 'string') return value;
      return value.trim() === '' ? undefined : value.trim();
    },
    z
      .string({ invalid_type_error: message })
      .regex(/^\d{4}-\d{2}-\d{2}$/, message)
      .refine(isRealIsoDate, message)
      .optional(),
  );

export const createVehicleSchema = z
  .object({
    make: z
      .string({ required_error: 'Enter the vehicle make.' })
      .trim()
      .min(1, 'Enter the vehicle make.')
      .max(80, 'Please use 80 characters or fewer for the make.'),
    model: z
      .string({ required_error: 'Enter the vehicle model.' })
      .trim()
      .min(1, 'Enter the vehicle model.')
      .max(80, 'Please use 80 characters or fewer for the model.'),
    // Optional in the database, but required by Admin Screen D ("Basic
    // information: make, model, trim, year"): a Prado TX and a Prado TZ-G are
    // different vehicles.
    trim: optionalText(80, 'Please use 80 characters or fewer for the trim.'),
    year: z.coerce
      .number({ invalid_type_error: 'Enter a valid year.' })
      .int('Enter a whole year.')
      .min(1900, 'Enter a year from 1900 onward.')
      .max(2100, 'Enter a year up to 2100.'),
    price: optionalPrice,
    mileage: optionalMileage,
    engineSize: optionalText(
      40,
      'Please use 40 characters or fewer for the engine size.',
    ),
    drivetrain: optionalText(
      20,
      'Please use 20 characters or fewer for the drivetrain.',
    ),
    colour: optionalText(
      40,
      'Please use 40 characters or fewer for the colour.',
    ),
    seats: optionalCount(1, 20, 'Enter a seat count from 1 to 20.'),
    doors: optionalCount(1, 10, 'Enter a door count from 1 to 10.'),
    fuelType: z.enum(FUEL_TYPES),
    transmission: z.enum(TRANSMISSIONS),
    bodyType: z.enum(BODY_TYPES),
    status: z.enum(VEHICLE_STATUSES).default('AVAILABLE'),
    vin: optionalText(32, 'Please use 32 characters or fewer for the VIN.'),
    description: optionalText(
      5000,
      'Please use 5000 characters or fewer for the description.',
    ),
    images: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Photo references cannot be empty.')
          .max(2048, 'Photo references must be 2048 characters or fewer.'),
      )
      .max(20, 'A vehicle can have up to 20 photos.')
      .default([]),
    features: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Feature names cannot be empty.')
          .max(120, 'Feature names must be 120 characters or fewer.'),
      )
      .max(50, 'A vehicle can list up to 50 features.')
      .default([]),
    featured: z.boolean().default(false),
    negotiable: z.boolean().default(false),
    newArrival: z.boolean().default(false),
  })
  .strict();

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

// Contract for the admin shipment write action -> `shipments`
// (prisma/schema.prisma, DESIGN.md Admin Screen M). `status` is free TEXT in
// the database and the shipment queries normalise unknown values into their
// own column, so it stays a bounded string rather than an enum: adding a
// shipment stage must not require a migration. The action stores the value
// as given, defaulting to `pending` when the caller omits it.
export const createShipmentSchema = z
  .object({
    vehicleId: recordId('Select a vehicle.'),
    status: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .min(1, 'Enter a shipment status.')
        .max(40, 'Please use 40 characters or fewer for the status.')
        .default('pending'),
    ),
    origin: optionalText(
      120,
      'Please use 120 characters or fewer for the origin.',
    ),
    destination: optionalText(
      120,
      'Please use 120 characters or fewer for the destination.',
    ),
    vessel: optionalText(
      120,
      'Please use 120 characters or fewer for the vessel.',
    ),
    eta: optionalDate('Enter a valid ETA date.'),
    note: optionalText(
      2000,
      'Please use 2000 characters or fewer for the note.',
    ),
  })
  .strict();

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>;

// Contract for the finance-gated costing action -> `costing_items`
// (prisma/schema.prisma; DESIGN.md Admin Screen L). `category` is free TEXT in
// the database, but the shipped screen offers exactly these five categories;
// an enum here rejects a typo before it becomes an ungroupable ledger row.
export const COSTING_CATEGORIES = [
  'purchase',
  'shipping',
  'duty',
  'clearing',
  'prep',
] as const;

export const createCostingItemSchema = z
  .object({
    vehicleId: recordId('Select a vehicle.'),
    category: z.enum(COSTING_CATEGORIES),
    description: z
      .string({ required_error: 'Enter a description.' })
      .trim()
      .min(1, 'Enter a description.')
      .max(500, 'Please use 500 characters or fewer for the description.'),
    amount: requiredMoney(
      'Enter a valid amount (0 or more, up to 2 decimal places).',
    ),
    paid: z.boolean().default(false),
  })
  .strict();

export type CreateCostingItemInput = z.infer<typeof createCostingItemSchema>;

// Contract for the finance-gated payment approval -> `payments`
// (prisma/schema.prisma; DESIGN.md Admin Screen K). The id follows the
// database's opaque-string key convention through recordId(), not z.cuid():
// existing rows are not guaranteed to be cuids (src/server/validation.ts).
export const approvePaymentSchema = z
  .object({
    paymentId: recordId('Select a valid payment.'),
  })
  .strict();

export type ApprovePaymentInput = z.infer<typeof approvePaymentSchema>;

// Contract for the public reserve flow -> `customers`, `deals` and (when a
// deposit is supplied) `payments` (prisma/schema.prisma; DESIGN.md Screen 6).
// This is customer-facing and intentionally has no staff guard: the action
// enforces rate limits instead (src/features/admin/actions.ts). `vehicleSlug`
// is the public identifier the action resolves to a vehicle, and `consent`
// must be true (DESIGN.md Section 4, Kenya Data Protection Act 2019).
//
// `viewingDate` is validated but not persisted yet: `deals` has no
// viewing-date column and this action does not create a `bookings` row. It
// stays in the contract so the form can collect the preferred date today and
// the action can start storing it without a breaking change.
export const PAYMENT_METHODS = [
  'bank_transfer',
  'cash',
  'mobile_money',
] as const;

// The consent checkbox is enforced at the boundary as well as in the UI
// (DESIGN.md Section 4, Kenya Data Protection Act 2019). A form sends 'on'
// when checked, so normalise it before the boolean check.
const consentSchema = z.preprocess(
  (value) => (value === 'on' || value === 'true' ? true : value),
  z.boolean().refine((value) => value === true, {
    message: 'You must accept the privacy policy',
  }),
);

export const createReservationSchema = z
  .object({
    vehicleSlug: z
      .string({ required_error: 'Select a vehicle.' })
      .trim()
      .min(1, 'Select a vehicle.')
      .max(120, 'Select a valid vehicle.')
      .regex(/^[a-z0-9-]+$/, 'Select a valid vehicle.'),
    buyerName: z
      .string({ required_error: 'Enter your full name.' })
      .trim()
      .min(2, 'Enter your full name.')
      .max(100, 'Please use 100 characters or fewer for your name.'),
    buyerEmail: z
      .string({ required_error: 'Enter your email address.' })
      .trim()
      .email('Enter a valid email address.')
      .max(254, 'Please use 254 characters or fewer for your email.')
      .transform((value) => value.toLowerCase()),
    buyerPhone: z
      .string({ required_error: 'Enter your phone number.' })
      .trim()
      .min(10, 'Enter a valid phone number.')
      .max(20, 'Enter a valid phone number.'),
    viewingDate: optionalIsoDate('Enter a valid viewing date.'),
    depositAmount: optionalMoney(
      'Enter a valid deposit (0 or more, up to 2 decimal places).',
    ),
    paymentMethod: z.preprocess(
      emptyToUndefined,
      z.enum(PAYMENT_METHODS).optional(),
    ),
    paymentReference: optionalText(
      100,
      'Please use 100 characters or fewer for the payment reference.',
    ),
    consent: consentSchema,
  })
  .strict();

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

// Contract for the admin Settings screen -> the single row in `settings`
// (prisma/schema.prisma; DESIGN.md Admin Screen F). Business contact values
// may remain as bracketed placeholders until the owner supplies real details
// (AGENTS.md Section 2), so the format checks accept a placeholder token as
// well as a real value. Currency, time zone and date format are constrained
// here so the stored row is always usable by the formatters.
const PLACEHOLDER_TOKEN = /^\[[^\]\r\n]{1,60}\]$/;

const settingsText = (message: string, max: number) =>
  z
    .string({ required_error: message })
    .trim()
    .min(1, message)
    .max(max, `Please use ${max} characters or fewer.`);

const settingsPhone = (message: string) =>
  z
    .string({ required_error: message })
    .trim()
    .min(7, message)
    .max(30, 'Please use 30 characters or fewer for a phone number.')
    .refine(
      (value) =>
        PLACEHOLDER_TOKEN.test(value) ||
        /^[+()\d][\d+()\s.-]{5,29}$/.test(value),
      message,
    );

const settingsEmail = z
  .string({ required_error: 'Enter an email address.' })
  .trim()
  .min(1, 'Enter an email address.')
  .max(254, 'Please use 254 characters or fewer for the email address.')
  .refine(
    (value) =>
      PLACEHOLDER_TOKEN.test(value) ||
      z.string().email().safeParse(value).success,
    'Enter a valid email address.',
  )
  .transform((value) =>
    PLACEHOLDER_TOKEN.test(value) ? value : value.toLowerCase(),
  );

const isValidTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;

export const saveSettingsSchema = z
  .object({
    businessName: settingsText('Enter the business name.', 120),
    phone: settingsPhone('Enter a valid phone number.'),
    whatsapp: settingsPhone('Enter a valid WhatsApp number.'),
    email: settingsEmail,
    address: settingsText('Enter the business address.', 200),
    city: settingsText('Enter the city.', 80),
    country: settingsText('Enter the country.', 80),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code, for example KES.')
      .default('KES'),
    timezone: z
      .string()
      .trim()
      .min(1, 'Choose a time zone.')
      .max(64, 'Please use 64 characters or fewer for the time zone.')
      .refine(
        isValidTimeZone,
        'Use a valid IANA time zone, for example Africa/Nairobi.',
      )
      .default('Africa/Nairobi'),
    dateFormat: z.enum(DATE_FORMATS).default('DD/MM/YYYY'),
    notifyEnquiries: z.boolean().default(true),
    notifyBookings: z.boolean().default(true),
    notifyReservations: z.boolean().default(true),
  })
  .strict();

export type SaveSettingsInput = z.infer<typeof saveSettingsSchema>;
