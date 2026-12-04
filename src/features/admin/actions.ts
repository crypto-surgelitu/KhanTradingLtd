'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, STAFF_ROLES } from '@/server/auth/guards';
import {
  createShipmentSchema,
  createVehicleSchema,
  type CreateVehicleInput,
} from './schemas';

// Admin write actions (DESIGN.md Section 8; Admin Screens D and M) ->
// `vehicles` and `shipments` (prisma/schema.prisma). Every action checks the
// staff role itself: the admin layout and middleware are never the only gates
// (AGENTS.md Section 8). `STAFF_ROLES` includes `sales`, which is correct —
// inventory is a sales responsibility (DESIGN.md Section 7.4) — while costing
// and payment data stay on `FINANCE_ROLES` in the query layer.
//
// `slug` is a public identifier and unique in the database. The action checks
// the catalogue first and appends a numeric suffix; if two creates race past
// that check, the unique constraint is the source of truth and the action
// retries once with a random suffix. A VIN collision is a real data conflict
// and is reported as one.

const VEHICLE_SAVE_FAILED = 'The vehicle could not be saved. Please try again.';
const SHIPMENT_SAVE_FAILED =
  'The shipment could not be saved. Please try again.';

function validationError(error: z.ZodError): ActionError {
  const unknownFields = unrecognizedKeysError(error.issues);

  if (unknownFields) {
    return unknownFields;
  }

  // Object-level refinements land in formErrors, where the generic copy would
  // point at nothing — surface them.
  const formMessage = error
    .flatten()
    .formErrors.find((message) => message.length > 0);

  return {
    code: 'VALIDATION',
    message: formMessage ?? 'Please check the highlighted fields and try again.',
    fieldErrors: toFieldErrors(error.flatten().fieldErrors),
  };
}

/** URL-friendly, ASCII-only, 120 characters at most. */
function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '');
}

/** Example: 2023 Toyota Land Cruiser -> "2023-toyota-land-cruiser". */
function buildVehicleSlug(input: {
  year: number;
  make: string;
  model: string;
}): string {
  return slugify(`${input.year} ${input.make} ${input.model}`) || 'vehicle';
}

async function uniqueVehicleSlug(base: string): Promise<string> {
  const rows = await prisma.vehicle.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const taken = new Set(rows.map((row) => row.slug));

  if (!taken.has(base)) return base;

  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }

  // One hundred variants of the same year/make/model is already implausible;
  // the random suffix (not a secret, just a collision breaker) keeps the
  // insert moving instead of failing.
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

/** P2002 target fields, e.g. ['slug'] or ['vehicles_vin_key']. */
function uniqueConstraintTarget(error: unknown): string[] {
  if (typeof error !== 'object' || error === null) return [];

  const candidate = error as { code?: unknown; meta?: unknown };

  if (candidate.code !== 'P2002') return [];
  if (typeof candidate.meta !== 'object' || candidate.meta === null) return [];

  const target = (candidate.meta as { target?: unknown }).target;

  if (Array.isArray(target)) {
    return target.filter((field): field is string => typeof field === 'string');
  }

  if (typeof target === 'string') return [target];

  return [];
}

/** Prisma P2003: an insert referenced a row that does not exist. */
function isForeignKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2003'
  );
}

function vehicleCreateData(input: CreateVehicleInput, slug: string) {
  return {
    slug,
    make: input.make,
    model: input.model,
    trim: input.trim ?? null,
    year: input.year,
    // A 2dp string keeps the value exact on its way into numeric(14,2); a raw
    // JavaScript float is what AGENTS.md Section 8 forbids for money.
    price: input.price === undefined ? null : input.price.toFixed(2),
    mileage: input.mileage ?? null,
    // Phase 9A columns: included only when they carry a value, so a database
    // that has not applied 20261204151700 yet keeps accepting vehicle creates
    // (Prisma only sends the columns present in `data`). Once a value is sent,
    // that migration must already have been applied by the owner.
    ...(input.engineSize !== undefined ? { engineSize: input.engineSize } : {}),
    ...(input.drivetrain !== undefined ? { drivetrain: input.drivetrain } : {}),
    ...(input.colour !== undefined ? { colour: input.colour } : {}),
    ...(input.seats !== undefined ? { seats: input.seats } : {}),
    ...(input.doors !== undefined ? { doors: input.doors } : {}),
    fuelType: input.fuelType,
    transmission: input.transmission,
    bodyType: input.bodyType,
    status: input.status,
    featured: input.featured,
    ...(input.negotiable ? { negotiable: true } : {}),
    ...(input.newArrival ? { newArrival: true } : {}),
    description: input.description ?? null,
    images: input.images,
    ...(input.features.length > 0 ? { features: input.features } : {}),
    vin: input.vin ?? null,
  };
}

/**
 * Creates a vehicle and returns its id and slug. Validation runs before any
 * database call, and every failure is a typed, user-safe error (AGENTS.md
 * Section 7) — Prisma detail never reaches the caller.
 */
export async function createVehicle(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = createVehicleSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  const baseSlug = buildVehicleSlug(parsed.data);
  let slug: string;

  try {
    slug = await uniqueVehicleSlug(baseSlug);
  } catch {
    return {
      ok: false,
      error: { code: 'INTERNAL', message: VEHICLE_SAVE_FAILED },
    };
  }

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const created = await prisma.vehicle.create({
        data: vehicleCreateData(parsed.data, slug),
        select: { id: true, slug: true },
      });

      return { ok: true, data: created };
    } catch (error) {
      const target = uniqueConstraintTarget(error);
      const lowered = target.map((field) => field.toLowerCase());

      if (lowered.some((field) => field.includes('vin'))) {
        return {
          ok: false,
          error: {
            code: 'CONFLICT',
            message: 'A vehicle with that VIN already exists.',
          },
        };
      }

      // Another create claimed the slug between the check and the insert.
      // Retry once with a random suffix; the unique index stays authoritative.
      if (lowered.some((field) => field.includes('slug')) && attempt < 2) {
        slug = `${baseSlug}-${Math.random().toString(36).slice(2, 8)}`;
        continue;
      }

      break;
    }
  }

  return {
    ok: false,
    error: { code: 'INTERNAL', message: VEHICLE_SAVE_FAILED },
  };
}

/**
 * Creates a shipment for an incoming vehicle (DESIGN.md Admin Screen M).
 * `vehicleId` is the only foreign key, so a P2003 is reported on that field
 * instead of as a generic failure; every other error stays opaque.
 */
export async function createShipment(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(STAFF_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = createShipmentSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  try {
    const created = await prisma.shipment.create({
      data: {
        vehicleId: parsed.data.vehicleId,
        status: parsed.data.status,
        origin: parsed.data.origin ?? null,
        destination: parsed.data.destination ?? null,
        vessel: parsed.data.vessel ?? null,
        eta: parsed.data.eta ?? null,
        note: parsed.data.note ?? null,
      },
      select: { id: true },
    });

    return { ok: true, data: created };
  } catch (error) {
    if (isForeignKeyError(error)) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'Please check the highlighted fields and try again.',
          fieldErrors: { vehicleId: ['Select an existing vehicle.'] },
        },
      };
    }

    return {
      ok: false,
      error: { code: 'INTERNAL', message: SHIPMENT_SAVE_FAILED },
    };
  }
}
