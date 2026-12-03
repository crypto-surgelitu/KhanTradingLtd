"use client";

import { useEffect, useState } from "react";
import {
  MAX_COMPARE_VEHICLES,
  useCompareVehicles,
} from "@/hooks/use-compare-vehicles";

// The "Comparing X of N vehicles" pill in the Compare screen hero (Phase C2).
// The count lives in the frontend-only localStorage selection, so this leaf
// hydrates it client-side.

export function CompareCountChip() {
  const { compareCount } = useCompareVehicles();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <p className="inline-flex w-fit items-center gap-2 rounded-full border border-stone bg-white px-3.5 py-1.5 font-body text-caption font-medium text-ink shadow-sm">
      <span aria-hidden="true" className="size-2 rounded-full bg-champagne" />
      <span>
        Comparing {hydrated ? compareCount : 0} of {MAX_COMPARE_VEHICLES} vehicles
      </span>
    </p>
  );
}
