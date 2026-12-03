"use client";

import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useSavedVehicles,
  type SavedVehicleSummary,
} from "@/hooks/use-saved-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Saved-vehicles heart (Phase D2 pivot): toggles the frontend-only localStorage
// summary store via useSavedVehicles — no server actions and no router
// refresh. The caller passes the vehicle summary the store snapshots.

type FavouriteToggleButtonProps = {
  vehicle: SavedVehicleSummary;
  className?: string;
};

export function FavouriteToggleButton({
  vehicle,
  className,
}: FavouriteToggleButtonProps) {
  const { isSaved, toggleSavedVehicle } = useSavedVehicles();
  const { showToast } = useToast();
  const saved = isSaved(vehicle.id);

  const handleToggle = () => {
    // Announce the resulting state before the hook re-renders.
    showToast(
      saved ? "Removed from Saved Vehicles" : "Added to Saved Vehicles",
      saved ? "removed" : "saved",
    );
    toggleSavedVehicle(vehicle);
  };

  return (
    <Button
      type="button"
      variant="iconLight"
      size="icon"
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${vehicle.title} from saved vehicles`
          : `Save ${vehicle.title}`
      }
      onClick={handleToggle}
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
