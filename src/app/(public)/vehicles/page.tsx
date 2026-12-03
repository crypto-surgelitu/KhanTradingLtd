import type { Metadata } from "next";
import { VehicleCard } from "@/components/shared/vehicle-card";
import { VehicleActiveFilters } from "@/features/vehicles/components/vehicle-active-filters";
import { VehicleFilterSidebar } from "@/features/vehicles/components/vehicle-filter-sidebar";
import { VehicleListEmpty } from "@/features/vehicles/components/vehicle-list-empty";
import { VehicleListPagination } from "@/features/vehicles/components/vehicle-list-pagination";
import { VehicleListToolbar } from "@/features/vehicles/components/vehicle-list-toolbar";
import { parseVehicleListSearch, getVehicles } from "@/lib/vehicles";
import { getSavedVehicles } from "@/features/vehicles/queries";

export const metadata: Metadata = {
  title: "Vehicles",
  description:
    "Inspected, certified luxury and commercial vehicles available for immediate delivery in Nairobi.",
};

// DESIGN.md Screen 2 — Vehicles. Server Component: filters and sorting run
// through the Zod-validated search-param boundary (src/lib/vehicles.ts) and
// the Prisma-backed list query (Phase 3 mock-to-DB swap); the heart state on
// each card is rendered from the visitor's saved list (Phase C2).

type VehiclesPageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

export default async function VehiclesPage({ searchParams }: VehiclesPageProps) {
  const filters = parseVehicleListSearch(searchParams ?? {});
  const [result, saved] = await Promise.all([
    getVehicles(filters),
    getSavedVehicles(),
  ]);
  const savedSlugs = new Set(saved.map((entry) => entry.slug));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-24">
      <VehicleListToolbar total={result.total} filters={filters} />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <VehicleFilterSidebar filters={filters} resultCount={result.total} />
        </div>

        <section
          aria-label="Vehicles"
          className="flex min-w-0 flex-col gap-6 lg:col-span-9"
        >
          <VehicleActiveFilters filters={filters} />

          {result.items.length === 0 ? (
            <VehicleListEmpty />
          ) : (
            <ul
              className={
                filters.view === "list"
                  ? "grid grid-cols-1 gap-6"
                  : "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
              }
            >
              {result.items.map((vehicle) => (
                <li key={vehicle.slug}>
                  <VehicleCard vehicle={vehicle} saved={savedSlugs.has(vehicle.slug)} />
                </li>
              ))}
            </ul>
          )}

          <VehicleListPagination
            filters={filters}
            page={result.page}
            pageCount={result.pageCount}
            total={result.total}
            rangeStart={result.rangeStart}
            rangeEnd={result.rangeEnd}
          />
        </section>
      </div>
    </div>
  );
}
