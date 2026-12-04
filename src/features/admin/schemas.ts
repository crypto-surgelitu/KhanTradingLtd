import { z } from 'zod';

// Contract for the admin vehicle write actions -> `vehicles`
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
