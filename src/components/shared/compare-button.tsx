"use client";

import { Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MAX_COMPARE_VEHICLES,
  useCompareVehicles,
} from "@/hooks/use-compare-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Compare toggle for vehicle cards (Phase C2, DESIGN.md Section 6 Screen 8):
// adds/removes the vehicle id in the frontend-only localStorage compare list.
// Over the cap it never mutates the list and toasts the limit instead.

type CompareButtonProps = {
  vehicleId: string;
  vehicleLabel: string;
  className?: string;
};

export function CompareButton({
  vehicleId,
  vehicleLabel,
  className,
}: CompareButtonProps) {
  const { isCompared, toggleCompare } = useCompareVehicles();
  const { showToast } = useToast();
  const compared = isCompared(vehicleId);

  const handleToggle = () => {
    const ok = toggleCompare(vehicleId);

    if (!ok) {
      showToast(`You can compare up to ${MAX_COMPARE_VEHICLES} vehicles.`, "removed");
      return;
    }

    showToast(
      compared ? "Removed from comparison" : "Added to comparison",
      compared ? "removed" : "saved",
    );
  };

  return (
    <Button
      type="button"
      variant="iconLight"
      size="icon"
      aria-pressed={compared}
      aria-label={
        compared
          ? `Remove ${vehicleLabel} from comparison`
          : `Compare ${vehicleLabel}`
      }
      title={compared ? "Remove from comparison" : "Add to comparison"}
      onClick={handleToggle}
      className={cn("shadow-sm", className)}
    >
      <Scale
        aria-hidden="true"
        className={cn(
          "size-5 transition-colors",
          compared ? "fill-champagne text-champagne" : "text-ink",
        )}
        strokeWidth={1.5}
      />
    </Button>
  );
}
