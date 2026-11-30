"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";

// TODO(saved-vehicles): persisted to localStorage via useSavedVehicles when
// vehicleId is present. Wire it to the real saved-list mutation
// (features/vehicles actions) when the backend contract lands
// (docs/TASKS.md, NEEDS-BACKEND: saved vehicles list).

type RemoveSavedButtonProps = {
  vehicleId?: string;
  vehicleTitle: string;
  defaultSaved?: boolean;
};

export function RemoveSavedButton({
  vehicleId,
  vehicleTitle,
  defaultSaved = true,
}: RemoveSavedButtonProps) {
  const { savedIds, toggleSaved } = useSavedVehicles();
  const [hasInteracted, setHasInteracted] = useState(false);
  const [localSaved, setLocalSaved] = useState(defaultSaved);
  const hasPersistedEntry = vehicleId ? savedIds.includes(vehicleId) : false;
  const saved = vehicleId
    ? hasInteracted
      ? hasPersistedEntry
      : hasPersistedEntry || defaultSaved
    : localSaved;

  const handleToggle = () => {
    setHasInteracted(true);
    if (vehicleId) {
      if (!hasInteracted && defaultSaved && !hasPersistedEntry) {
        setLocalSaved(false);
        return;
      }
      toggleSaved(vehicleId);
    }
    setLocalSaved((current) => !current);
  };

  return (
    <Button
      type="button"
      variant="iconLight"
      size="icon"
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${vehicleTitle} from saved vehicles`
          : `Save ${vehicleTitle} to saved vehicles`
      }
      title="Remove from shortlist"
      className="absolute top-3 right-3 shadow-sm"
      onClick={handleToggle}
    >
      <Heart
        aria-hidden="true"
        strokeWidth={1.5}
        className={cn("size-5", saved ? "fill-danger text-danger" : "text-ink")}
      />
    </Button>
  );
}
