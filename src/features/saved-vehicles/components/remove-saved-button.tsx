"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";

// Orphaned since Phase C2 (its saved-list card left the screen) — kept
// compiling against the Phase D2 hook API: id-based removal from the
// localStorage summary store. TODO(KHANS TRADING Ltd / owner): confirm
// deletion with the other mock-era saved leaves (docs/TASKS.md).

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
  const { isSaved, removeSavedVehicle } = useSavedVehicles();
  const [hasInteracted, setHasInteracted] = useState(false);
  const [localSaved, setLocalSaved] = useState(defaultSaved);
  const hasPersistedEntry = vehicleId ? isSaved(vehicleId) : false;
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
      removeSavedVehicle(vehicleId);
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
