import { Skeleton } from "@/components/shared/skeleton";

// Mirrors the DESIGN.md Section 4 vehicle card silhouette: 4:3 media, title
// and trim lines, price, the 2x2 spec row and the footer actions. Shown while
// vehicle lists stream in; purely decorative for assistive technology.
export function VehicleCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-md border border-stone bg-white"
    >
      <Skeleton className="aspect-card w-full rounded-none" />
      <div className="flex flex-col gap-3 p-4 lg:p-5">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-6 w-2/5" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-stone pt-3">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="mt-auto flex items-center gap-2 pt-2">
          <Skeleton className="h-11 flex-1 lg:h-12" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
    </div>
  );
}
