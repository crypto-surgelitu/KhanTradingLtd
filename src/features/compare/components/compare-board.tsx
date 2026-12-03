"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useCompareVehicles } from "@/hooks/use-compare-vehicles";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";
import {
  getCompareVehicles,
  type CompareVehicleData,
} from "@/features/compare/components/compare-actions";
import { CompareControls } from "@/features/compare/components/compare-controls";
import { CompareTable } from "@/features/compare/components/compare-table";

// Compare screen data leaf (Phase C2): reads the frontend-only localStorage
// selection, resolves it through the compare server action (over the existing
// getVehicleBySlug query), and renders the Screen 8 matrix. Empty and loading
// states are simple Section 4-style states; removed ids vanish from the matrix
// because the lookup drops rows that no longer exist.

export function CompareBoard() {
  const { compareIds, removeCompare, clearCompare } = useCompareVehicles();
  // "From Saved" count comes from the same frontend-only localStorage store
  // the Saved screen renders (Phase D2 pivot).
  const { savedCount } = useSavedVehicles();
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [vehicles, setVehicles] = useState<CompareVehicleData[]>([]);
  const requestRef = useRef(0);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);

    void getCompareVehicles(compareIds)
      .then((rows) => {
        if (requestRef.current !== requestId) return;
        setVehicles(rows);
        setLoading(false);
      })
      .catch(() => {
        if (requestRef.current !== requestId) return;
        setVehicles([]);
        setLoading(false);
      });
  }, [hydrated, compareIds]);

  if (!hydrated || loading) {
    return (
      <p className="mx-auto max-w-7xl px-4 pb-20 font-body text-small text-slate sm:px-6 lg:px-8">
        Loading comparison…
      </p>
    );
  }

  if (vehicles.length === 0) {
    return (
      <section aria-label="Empty comparison" className="pb-20">
        <div className="mx-auto flex max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
          <div className="flex w-full max-w-xl flex-col items-center gap-4 rounded-md border border-stone bg-white px-6 py-16 text-center shadow-md">
            <Inbox aria-hidden="true" className="size-10 text-mist" strokeWidth={1.5} />
            <p className="font-body text-body-l text-slate">
              No vehicles selected to compare yet. Add vehicles from the
              showroom to compare them side-by-side.
            </p>
            <Link href="/vehicles" className={buttonVariants({ variant: "primary" })}>
              Browse vehicles
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <CompareControls onClear={clearCompare}>
      <section aria-labelledby="compare-matrix-heading">
        <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <h2 id="compare-matrix-heading" className="sr-only">
            Comparison matrix
          </h2>
          <CompareTable
            vehicles={vehicles}
            savedCount={savedCount}
            onRemove={removeCompare}
          />
        </div>
      </section>
    </CompareControls>
  );
}
