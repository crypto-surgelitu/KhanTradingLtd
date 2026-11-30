import { Skeleton } from "@/components/shared/skeleton";
import { VehicleCardSkeleton } from "@/components/shared/vehicle-card-skeleton";

// Loading skeleton for the Vehicles screen (DESIGN.md Screen 2). The sidebar
// and header blocks use the shared slate skeleton; each card mirrors the real
// vehicle card so the grid does not jump when results arrive. The visible
// placeholders are decorative; the sr-only status line announces the wait.

export default function VehiclesLoading() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading vehicles
      </p>

      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pb-18 lg:px-8 lg:pb-24"
      >
        <div className="flex flex-col gap-4 pb-8">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-md lg:col-span-3" />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-9 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <VehicleCardSkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
