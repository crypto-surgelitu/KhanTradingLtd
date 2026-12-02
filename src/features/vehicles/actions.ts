'use server';

import { prisma } from '@/lib/prisma';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/server/action-contract';
import { recordId } from '@/server/validation';

// Phase C1 — saved vehicles (DESIGN.md Section 6, Screen 7).
//
// These are PUBLIC-but-authenticated actions: any signed-in visitor may save
// vehicles, staff roles are not required. `requireAuth()` is deliberately NOT
// used here because it `redirect()`s (page/action-throwing behaviour) instead
// of returning a typed result; the session is read with `createClient()` and
// a missing user becomes a plain UNAUTHORIZED ActionResult (AGENTS.md
// Section 7: never throw raw errors at the UI).
//
// KNOWN GAP (flagged in docs/TASKS.md): there is no public signup flow, and
// the app's `users` table is provisioned only for staff. `SavedVehicle.userId`
// stores the Supabase auth uid and is a foreign key to `users(id)`, so a save
// only persists once a matching `users` row exists for that uid. Until
// account provisioning lands, anonymous visitors receive UNAUTHORIZED and
// signed-in users without a users row get a safe INTERNAL error — nothing is
// faked or auto-created behind the caller's back.

const vehicleIdSchema = recordId('Select a valid vehicle.');

function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  return (error as { code?: unknown }).code === 'P2002';
}

async function getCurrentUserId(): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return error || !user ? null : user.id;
}

/**
 * Saves a vehicle for the signed-in visitor. The id may be the primary key or
 * the listing slug (the detail page carries the slug). Saving an already
 * saved vehicle succeeds again — the unique (userId, vehicleId) pair makes
 * the write idempotent.
 */
export async function saveVehicle(
  vehicleId: string,
): Promise<ActionResult<{ saved: boolean }>> {
  const userId = await getCurrentUserId();

  if (!userId) {
    return {
      ok: false,
      error: { code: 'UNAUTHORIZED', message: 'Please log in to save vehicles.' },
    };
  }

  const parsed = vehicleIdSchema.safeParse(vehicleId);

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Select a valid vehicle.',
        fieldErrors: { vehicleId: ['Select a valid vehicle.'] },
      },
    };
  }

  try {
    // Resolve slug OR primary key, like every other vehicle write.
    const vehicle = await prisma.vehicle.findFirst({
      where: { OR: [{ id: parsed.data }, { slug: parsed.data }] },
      select: { id: true },
    });

    if (!vehicle) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'That vehicle is no longer listed.',
          fieldErrors: { vehicleId: ['That vehicle is no longer listed.'] },
        },
      };
    }

    try {
      await prisma.savedVehicle.create({
        data: { userId, vehicleId: vehicle.id },
      });
    } catch (error) {
      // Already saved: the unique pair makes a duplicate a success, not a
      // failure. Anything else re-throws into the INTERNAL catch below.
      if (!isUniqueConstraintError(error)) {
        throw error;
      }
    }

    return { ok: true, data: { saved: true } };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The vehicle could not be saved. Please try again.',
      },
    };
  }
}

/**
 * Removes a vehicle from the visitor's saved list. Idempotent: removing a
 * vehicle that was never saved (or was already removed) still succeeds.
 * Slug-or-PK resolved like saveVehicle; if the vehicle row is gone the raw id
 * is still used so a stale saved row can be cleaned up.
 */
export async function unsaveVehicle(
  vehicleId: string,
): Promise<ActionResult<{ unsaved: boolean }>> {
  const userId = await getCurrentUserId();

  if (!userId) {
    return {
      ok: false,
      error: { code: 'UNAUTHORIZED', message: 'Please log in to save vehicles.' },
    };
  }

  const parsed = vehicleIdSchema.safeParse(vehicleId);

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Select a valid vehicle.',
        fieldErrors: { vehicleId: ['Select a valid vehicle.'] },
      },
    };
  }

  try {
    const vehicle = await prisma.vehicle.findFirst({
      where: { OR: [{ id: parsed.data }, { slug: parsed.data }] },
      select: { id: true },
    });

    await prisma.savedVehicle.deleteMany({
      where: { userId, vehicleId: vehicle?.id ?? parsed.data },
    });

    return { ok: true, data: { unsaved: true } };
  } catch {
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The vehicle could not be removed. Please try again.',
      },
    };
  }
}
