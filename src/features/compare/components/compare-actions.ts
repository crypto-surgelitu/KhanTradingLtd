'use server';

import { getVehicleBySlug } from '@/lib/vehicles';
import type { VehicleStatusUi } from '@/lib/vehicles';

// Client-callable compare payload (Phase C2). The compare selection is
// frontend-only localStorage (Phase C1 contract), so the Compare screen
// resolves its selected ids through this thin server action over the
// existing getVehicleBySlug query (the picker-search-actions.ts precedent).
// Rows the query cannot answer honestly render "Not recorded" in the UI.

export type CompareVehicleData = {
  slug: string;
  title: string;
  reference: string;
  price: number;
  status: VehicleStatusUi;
  image: string;
  imageAlt: string;
  year: number;
  trim: string;
  bodyType: string;
  mileageKm: number;
  transmission: string;
  fuelType: string;
};

export async function getCompareVehicles(
  ids: string[],
): Promise<CompareVehicleData[]> {
  const requested = ids.slice(0, 10);
  const results = await Promise.all(requested.map((id) => getVehicleBySlug(id)));

  return results.flatMap((vehicle) =>
    vehicle
      ? [
          {
            slug: vehicle.slug,
            title: vehicle.title,
            reference: vehicle.reference,
            price: vehicle.price,
            status: vehicle.gallery.status,
            image: vehicle.gallery.cover.src,
            imageAlt: vehicle.gallery.cover.alt,
            year: vehicle.year,
            trim: vehicle.trim,
            bodyType: vehicle.bodyTypeDisplay,
            mileageKm: vehicle.mileageKm,
            transmission: vehicle.transmission,
            fuelType: vehicle.fuelType,
          },
        ]
      : [],
  );
}
