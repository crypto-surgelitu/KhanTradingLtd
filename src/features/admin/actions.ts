'use server';

import { randomBytes } from 'node:crypto';

import { Prisma } from '@prisma/client';
import { headers } from 'next/headers';
import { z } from 'zod';

import { enforceRateLimit, getClientKey } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';
import {
  toActionInput,
  toFieldErrors,
  unrecognizedKeysError,
  type ActionError,
  type ActionResult,
} from '@/server/action-contract';
import { checkStaff, FINANCE_ROLES, STAFF_ROLES, type Role } from '@/server/auth/guards';
import { isRecordNotFoundError } from '@/server/prisma-errors';
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit';
import {
  approvePaymentSchema,
  createCostingItemSchema,
  createReservationSchema,
  createShipmentSchema,
  createVehicleSchema,
  saveSettingsSchema,
  type CreateVehicleInput,
} from './schemas';

// Write actions for admin inventory, finance and the public reserve flow
// (DESIGN.md Sections 7.3 and 8; Admin Screens D, L and M) -> `vehicles`,
// `shipments`, `costing_items`, `customers`, `deals` and `payments`
// (prisma/schema.prisma). Every staff action checks its role itself — the
// admin layout and middleware are never the only gates (AGENTS.md Section 8).
// `createReservation` is deliberately public and is rate-limited instead.
// `STAFF_ROLES` includes `sales`, which is correct — inventory is a sales
// responsibility (DESIGN.md Section 7.4) — while costing and payment data
// stay on `FINANCE_ROLES`.
//
// `slug` is a public identifier and unique in the database. The action checks
// the catalogue first and appends a numeric suffix; if two creates race past
// that check, the unique constraint is the source of truth and the action
// retries once with a random suffix. A VIN collision is a real data conflict
// and is reported as one.

const VEHICLE_SAVE_FAILED = 'The vehicle could not be saved. Please try again.';
const SHIPMENT_SAVE_FAILED =
  'The shipment could not be saved. Please try again.';
const COSTING_SAVE_FAILED =
  'The costing item could not be saved. Please try again.';
const PAYMENT_APPROVE_FAILED =
  'The payment could not be approved. Please try again.';
const SETTINGS_SAVE_FAILED =
  'The settings could not be saved. Please try again.';
const RESERVATION_FAILED =
  'The reservation could not be created. Please try again.';
const RESERVATION_UNAVAILABLE = 'That vehicle is no longer available.';

const RESERVATION_PER_IP_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
// Generous on purpose: a tight shared bucket is a denial-of-service against
// the conversion path (same reasoning as the other public actions).
const RESERVATION_GLOBAL_LIMIT = { limit: 200, windowMs: 10 * 60 * 1000 };
const RESERVATION_RATE_LIMITED =
  'Too many reservation requests from this connection. Please try again in a few minutes.';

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

/** Prisma P2002: a unique constraint (here, the deal reference) collided. */
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

/** Example: RES-9F3A1C. Six random hex characters, uppercase. */
function buildReservationReference(): string {
  return `RES-${randomBytes(3).toString('hex').toUpperCase()}`;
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

/**
 * Records one cost line against a vehicle (DESIGN.md Admin Screen L, Section
 * 7.3). Restricted to the finance roles: sales must never see or write
 * costing data (DESIGN.md Section 7.4). The amount arrives as a canonical 2dp
 * string from the schema, so it never passes through a JavaScript float.
 */
export async function createCostingItem(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(FINANCE_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = createCostingItemSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  try {
    const created = await prisma.costingItem.create({
      data: {
        vehicleId: parsed.data.vehicleId,
        category: parsed.data.category,
        description: parsed.data.description,
        amount: parsed.data.amount,
        paid: parsed.data.paid,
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
      error: { code: 'INTERNAL', message: COSTING_SAVE_FAILED },
    };
  }
}

/**
 * Approves a payment awaiting verification: `pending_verification` ->
 * `confirmed` (DESIGN.md Section 7 Payment.status; Admin Screen K).
 * Finance-gated because payments are finance data and `STAFF_ROLES` includes
 * `sales` (DESIGN.md Section 7.4, AGENTS.md Section 8).
 *
 * The update is one conditional statement, so two concurrent approvals cannot
 * both transition the row: the loser re-reads and returns either the
 * idempotent success (already confirmed) or `CONFLICT` (failed/refunded).
 * `approvedAt` records when; the audit-log table required by AGENTS.md
 * Section 8 (who, before and after) is still the open gap in docs/TASKS.md.
 */
export async function approvePayment(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(FINANCE_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = approvePaymentSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  const paymentId = parsed.data.paymentId;

  try {
    const updated = await prisma.payment.updateMany({
      where: {
        id: paymentId,
        status: 'PENDING_VERIFICATION',
        deletedAt: null,
      },
      data: { status: 'CONFIRMED', approvedAt: new Date() },
    });

    if (updated.count === 1) {
      return { ok: true, data: { id: paymentId } };
    }

    const current = await prisma.payment.findFirst({
      where: { id: paymentId, deletedAt: null },
      select: { status: true },
    });

    if (!current) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That payment no longer exists.' },
      };
    }

    if (current.status === 'CONFIRMED') {
      return { ok: true, data: { id: paymentId } };
    }

    return {
      ok: false,
      error: {
        code: 'CONFLICT',
        message: 'Only a payment awaiting verification can be approved.',
      },
    };
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return {
        ok: false,
        error: { code: 'NOT_FOUND', message: 'That payment no longer exists.' },
      };
    }

    return {
      ok: false,
      error: { code: 'INTERNAL', message: PAYMENT_APPROVE_FAILED },
    };
  }
}

/**
 * Public reserve flow (DESIGN.md Screen 6): reuses or creates the customer by
 * email, creates the deal at `VEHICLE_RESERVED`, and records the deposit as a
 * payment when one was supplied. Deliberately has no staff guard — this is
 * customer-facing — so it is rate-limited on the same two layers as the other
 * public actions (AGENTS.md Section 8). The whole write is one transaction.
 *
 * Not yet enforced here, and required before the form ships: Turnstile.
 * Consent is required by the schema (`consent === true`) and re-checked below
 * (Kenya DPA 2019, DESIGN.md Section 4).
 */
export async function createReservation(
  input: unknown,
): Promise<ActionResult<{ dealId: string; reference: string }>> {
  // Shared Upstash backstop before validation; fail-open when credentials are
  // unset (src/lib/rate-limit.ts). The key is scoped to reservations so it
  // does not consume the booking/enquiry buckets.
  const sharedLimit = await enforceRateLimit(
    `reservation:${await getClientKey()}`,
    5,
    '1 h',
  );

  if (!sharedLimit.ok) {
    return {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again in a few minutes.',
      },
    };
  }

  const parsed = createReservationSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  // Defence in depth: the schema already requires `consent === true`, but the
  // action refuses to proceed unless the caller explicitly opted in (Kenya DPA
  // 2019, DESIGN.md Section 4).
  if (parsed.data.consent !== true) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'You must accept the privacy policy',
        fieldErrors: { consent: ['You must accept the privacy policy'] },
      },
    };
  }

  const ip = getClientIp({ headers: headers() });

  if (!checkRateLimit(`reservation:${ip}`, RESERVATION_PER_IP_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RESERVATION_RATE_LIMITED },
    };
  }

  if (!checkRateLimit('reservation:global', RESERVATION_GLOBAL_LIMIT).allowed) {
    return {
      ok: false,
      error: { code: 'RATE_LIMITED', message: RESERVATION_RATE_LIMITED },
    };
  }

  try {
    const vehicle = await prisma.vehicle.findUnique({
      where: { slug: parsed.data.vehicleSlug },
      select: { id: true, price: true, status: true },
    });

    if (!vehicle || vehicle.status !== 'AVAILABLE') {
      return {
        ok: false,
        error: { code: 'CONFLICT', message: RESERVATION_UNAVAILABLE },
      };
    }

    // Decimal arithmetic, not floats: price and deposit are numeric(14,2).
    // A deposit larger than the price would make `balanceDue` negative, which
    // the ledger cannot represent meaningfully; reject it rather than hide it.
    const deposit = new Prisma.Decimal(parsed.data.depositAmount ?? '0');
    const price = vehicle.price;

    if (price && deposit.gt(price)) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'The deposit cannot exceed the vehicle price.',
          fieldErrors: {
            depositAmount: ['The deposit cannot exceed the vehicle price.'],
          },
        },
      };
    }

    const balanceDue = price
      ? price.minus(deposit)
      : new Prisma.Decimal(0);
    const hasDeposit = deposit.gt(0);

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const reference = buildReservationReference();

      try {
        const result = await prisma.$transaction(async (tx) => {
          // `customers.email` is nullable and NOT unique, so Prisma `upsert`
          // cannot target it. Match case-insensitively and only among live
          // rows; a soft-deleted customer is never resurrected.
          const existing = await tx.customer.findFirst({
            where: {
              email: { equals: parsed.data.buyerEmail, mode: 'insensitive' },
              deletedAt: null,
            },
            select: { id: true },
          });

          const customerId =
            existing?.id ??
            (
              await tx.customer.create({
                data: {
                  name: parsed.data.buyerName,
                  email: parsed.data.buyerEmail,
                  phone: parsed.data.buyerPhone,
                  source: 'WEBSITE',
                },
                select: { id: true },
              })
            ).id;

          const deal = await tx.deal.create({
            data: {
              reference,
              customerId,
              vehicleId: vehicle.id,
              type: 'LOCAL_STOCK',
              stage: 'VEHICLE_RESERVED',
              agreedPrice: price ? price.toFixed(2) : null,
              depositPaid: deposit.toFixed(2),
              balanceDue: balanceDue.toFixed(2),
            },
            select: { id: true },
          });

          if (hasDeposit) {
            await tx.payment.create({
              data: {
                dealId: deal.id,
                amount: deposit.toFixed(2),
                // A deposit always has a method in the database; the reserve
                // form defaults to the primary channel (bank transfer).
                method: parsed.data.paymentMethod ?? 'bank_transfer',
                reference: parsed.data.paymentReference ?? null,
              },
            });
          }

          return { dealId: deal.id, reference };
        });

        return { ok: true, data: result };
      } catch (error) {
        // The transaction rolled back, so retrying cannot duplicate anything.
        if (isUniqueConstraintError(error) && attempt < 2) {
          continue;
        }

        // The vehicle disappeared between the check and the insert.
        if (isForeignKeyError(error)) {
          return {
            ok: false,
            error: { code: 'CONFLICT', message: RESERVATION_UNAVAILABLE },
          };
        }

        return {
          ok: false,
          error: { code: 'INTERNAL', message: RESERVATION_FAILED },
        };
      }
    }

    return {
      ok: false,
      error: { code: 'INTERNAL', message: RESERVATION_FAILED },
    };
  } catch {
    return {
      ok: false,
      error: { code: 'INTERNAL', message: RESERVATION_FAILED },
    };
  }
}

// Seeded by supabase/migrations/20261205110454_add_settings.sql. The fixed id
// lets saveSettings upsert exactly one row without a read-then-create race.
const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

// Owner, Manager and the seeded ADMIN role (DESIGN.md Section 7.4: Settings is
// a system screen; Accounts and Sales do not configure the business).
const SETTINGS_ROLES: readonly Role[] = ['ADMIN', 'owner', 'manager'];

/**
 * Saves the single settings row (DESIGN.md Admin Screen F). Upsert on the
 * seeded fixed id so the first save after a fresh migration and every later
 * save take the same code path.
 */
export async function saveSettings(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const staff = await checkStaff(SETTINGS_ROLES);

  if (!staff.ok) {
    return { ok: false, error: staff.error };
  }

  const parsed = saveSettingsSchema.safeParse(toActionInput(input));

  if (!parsed.success) {
    return { ok: false, error: validationError(parsed.error) };
  }

  const data = parsed.data;

  try {
    const saved = await prisma.settings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...data },
      update: data,
      select: { id: true },
    });

    return { ok: true, data: saved };
  } catch {
    return {
      ok: false,
      error: { code: 'INTERNAL', message: SETTINGS_SAVE_FAILED },
    };
  }
}
