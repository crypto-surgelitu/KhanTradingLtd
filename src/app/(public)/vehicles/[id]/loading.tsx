import { Skeleton } from "@/components/shared/skeleton";

// Loading skeleton for Vehicle Detail (DESIGN.md Screen 3): breadcrumb, the
// 8/4 gallery and purchase-card split, then the specification blocks. It
// mirrors the real grid so the sticky purchase card does not jump on load. The
// visible placeholders are decorative; the sr-only status line announces the
// wait.

export default function VehicleDetailLoading() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading vehicle details
      </p>

      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pb-24"
      >
        <div className="flex flex-col gap-3 pb-6">
          <Skeleton className="h-4 w-64" />
        </div>

        <div className="grid grid-cols-1 gap-y-12 lg:grid-cols-12 lg:gap-x-8">
          <div className="min-w-0 lg:col-span-8 lg:row-start-1">
            <Skeleton className="aspect-video w-full rounded-md" />
            <div className="mt-3 grid grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="aspect-card rounded-md" />
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
            <div className="flex flex-col gap-4 rounded-md border border-stone bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-8 w-2/5" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:col-span-8 lg:row-start-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="mt-6 h-6 w-48" />
            <Skeleton className="h-64 w-full rounded-md" />
          </div>
        </div>
      </div>
    </>
  );
}
