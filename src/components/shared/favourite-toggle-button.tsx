"use client";

import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";

// TODO(saved-vehicles): persists per vehicle id to localStorage via useSavedVehicles.
// Wire to the backend saved-vehicles mutation (src/features/vehicles/actions.ts)
// once the server contract is ready.

type FavouriteToggleButtonProps = {
  vehicleId: string;
  vehicleLabel: string;
  className?: string;
};

export function FavouriteToggleButton({
  vehicleId,
  vehicleLabel,
  className,
}: FavouriteToggleButtonProps) {
  const { isSaved, toggleSaved } = useSavedVehicles();
  const saved = isSaved(vehicleId);

  return (
    <Button
      type="button"
      variant="iconLight"
      size="icon"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${vehicleLabel} from saved vehicles` : `Save ${vehicleLabel}`}
      onClick={() => toggleSaved(vehicleId)}
      className={cn("shadow-sm", className)}
    >
      <Heart
        aria-hidden="true"
        className={cn(
          "size-5 transition-colors",
          saved ? "fill-champagne text-champagne" : "text-ink",
        )}
        strokeWidth={1.5}
      />
    </Button>
  );
}
