import 'server-only';

import { prisma } from '@/lib/prisma';
import { createClient } from '@/lib/supabase/server';
import {
  fuelToDisplay,
  statusToUi,
  transmissionToDisplay,
  type VehicleStatusUi,
} from '@/lib/vehicles';

// Phase C1 — saved vehicles query (DESIGN.md Section 6, Screen 7).
//
// Reads the signed-in visitor's saved list from `saved_vehicles` with the
// vehicle joined. The session is read with `createClient()` (NOT
// `requireAuth()`, which redirects) and a missing user yields the honest
// empty list. Rows are mapped to a plain, serialisable DTO — Prisma Decimal
// prices and Date objects never cross the RSC boundary (Phase 3 precedent).
// The richer card fields in `src/features/saved-vehicles/mocks.ts`
// (modelLine, metaNote, stockNumber, thumb, engineCc, compareLabel) have no
// columns yet and stay frontend-side; this DTO carries only real data.

export type SavedVehicleEntry = {
  savedAt: string;
  vehicleId: string;
  slug: string;
  title: string;
  year: number;
  make: string;
  model: string;
  price: number;
  status: VehicleStatusUi;
  image: string;
  imageAlt: string;
  mileageKm: number;
  transmission: string;
  fuelType: string;
};

/**
 * The signed-in visitor's saved vehicles, newest save first. Returns `[]`
 * for anonymous callers or a database failure — never invented rows.
 */
export async function getSavedVehicles(): Promise<SavedVehicleEntry[]> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return [];
  }

  try {
    const rows = await prisma.savedVehicle.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: { vehicle: true },
    });

    return rows.map(({ createdAt, vehicle }) => ({
      savedAt: createdAt.toISOString(),
      vehicleId: vehicle.id,
      slug: vehicle.slug,
      title:
        `${vehicle.year} ${vehicle.make} ${vehicle.model}` +
        (vehicle.trim ? ` ${vehicle.trim}` : ''),
      year: vehicle.year,
      make: vehicle.make,
      model: vehicle.model,
      price: vehicle.price === null ? 0 : Number(vehicle.price),
      status: statusToUi(vehicle.status),
      image: vehicle.images[0] ?? '',
      imageAlt: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
      mileageKm: vehicle.mileage ?? 0,
      transmission: transmissionToDisplay(vehicle.transmission),
      fuelType: fuelToDisplay(vehicle.fuelType),
    }));
  } catch {
    return [];
  }
}
