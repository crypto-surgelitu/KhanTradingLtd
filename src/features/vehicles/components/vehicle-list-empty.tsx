import Link from "next/link";
import { Car, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// DESIGN.md Section 4 empty state (line icon, one sentence, actions) with the
// Screen 2 specific actions: clear the filters or request the vehicle.

export function VehicleListEmpty() {
  return (
    <div className="flex flex-col items-center gap-6 rounded-md border border-stone bg-white px-6 py-16 text-center shadow-sm sm:p-16">
      <div className="relative flex size-16 items-center justify-center rounded-full border border-champagne/30 bg-champagne-tint/60 text-champagne-dark shadow-sm">
        <SearchX aria-hidden="true" className="size-6 text-champagne-dark" strokeWidth={1.5} />
        <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border border-stone bg-white text-ink shadow-sm">
          <Car aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        </span>
      </div>
      <h2 className="max-w-md font-heading text-h3 text-ink lg:text-h3-lg">
        No vehicles match your filters.
      </h2>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/vehicles" className={buttonVariants({ variant: "secondary" })}>
          Clear filters
        </Link>
        <Link
          href="/request-vehicle"
          className={buttonVariants({ variant: "primary" })}
        >
          Request this vehicle
        </Link>
      </div>
    </div>
  );
}
