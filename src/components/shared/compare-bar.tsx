"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  MAX_COMPARE_VEHICLES,
  useCompareVehicles,
} from "@/hooks/use-compare-vehicles";

// Sticky comparison bar (Phase C2): appears once 2+ vehicles are in the
// frontend-only compare list and links to the Compare screen. Classes follow
// the comparison summary dock from the Compare screen export. Hidden on the
// Compare screen itself — it is already showing the comparison.

export function CompareBar() {
  const pathname = usePathname();
  const { compareCount, clearCompare } = useCompareVehicles();

  if (compareCount < 2 || pathname === "/compare") return null;

  return (
    <aside
      aria-label="Comparison summary"
      className="pointer-events-none fixed bottom-6 left-1/2 z-40 w-full max-w-4xl -translate-x-1/2 px-4"
    >
      <div className="pointer-events-auto flex items-center justify-between gap-4 rounded-md border border-graphite bg-ink p-4 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/10">
            <Scale aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          </span>
          <div>
            <p className="font-body text-small font-medium text-white">
              Comparing {compareCount} of {MAX_COMPARE_VEHICLES} vehicles
            </p>
            <p className="font-body text-caption text-mist">
              Open the comparison to review specifications side-by-side.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/compare" className={buttonVariants({ variant: "accent" })}>
            Compare Now
          </Link>
          <button
            type="button"
            aria-label="Clear comparison"
            onClick={clearCompare}
            className="flex size-11 items-center justify-center rounded-full text-mist transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
