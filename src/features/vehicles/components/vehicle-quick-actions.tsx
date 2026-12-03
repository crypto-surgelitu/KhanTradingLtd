"use client";

import { useState } from "react";
import { Check, Heart, Scale, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MAX_COMPARE_VEHICLES,
  useCompareVehicles,
} from "@/hooks/use-compare-vehicles";
import {
  useSavedVehicles,
  type SavedVehicleSummary,
} from "@/hooks/use-saved-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Sidebar utility bar (save, compare, share) — Phase D2 pivot: save toggles
// the frontend-only localStorage summary store (same source of truth as the
// card hearts and the gallery), compare toggles the frontend-only compare
// list (Phase C1 contract). No server actions, no refresh.

type VehicleQuickActionsProps = {
  vehicle: SavedVehicleSummary;
};

export function VehicleQuickActions({ vehicle }: VehicleQuickActionsProps) {
  const { showToast } = useToast();
  const { isSaved, toggleSavedVehicle } = useSavedVehicles();
  const { isCompared, toggleCompare } = useCompareVehicles();
  const [copied, setCopied] = useState(false);
  const saved = isSaved(vehicle.id);
  const compared = isCompared(vehicle.id);

  const handleSaveToggle = () => {
    // Announce the resulting state before the hook re-renders.
    showToast(
      saved ? "Removed from Saved Vehicles" : "Added to Saved Vehicles",
      saved ? "removed" : "saved",
    );
    toggleSavedVehicle(vehicle);
  };

  const handleCompareToggle = () => {
    const ok = toggleCompare(vehicle.id);

    if (!ok) {
      showToast(`You can compare up to ${MAX_COMPARE_VEHICLES} vehicles.`, "removed");
      return;
    }

    showToast(
      compared ? "Removed from comparison" : "Added to comparison",
      compared ? "removed" : "saved",
    );
  };

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const itemClass =
    "flex min-h-11 items-center gap-2 p-2 font-body text-small text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

  return (
    <div className="flex items-center justify-around border-t border-stone pt-2">
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? "Remove vehicle from saved vehicles" : "Save vehicle"}
        onClick={handleSaveToggle}
        className={cn(itemClass, saved && "text-ink")}
      >
        <Heart
          aria-hidden="true"
          className={cn("size-5", saved && "fill-current text-champagne")}
          strokeWidth={1.5}
        />
        {saved ? "Saved" : "Save"}
      </button>
      <span aria-hidden="true" className="text-stone">
        |
      </span>
      <button
        type="button"
        aria-pressed={compared}
        aria-label={
          compared ? "Remove vehicle from comparison" : "Add vehicle to comparison"
        }
        onClick={handleCompareToggle}
        className={cn(itemClass, compared && "text-ink")}
      >
        <Scale
          aria-hidden="true"
          className={cn("size-5", compared && "text-champagne")}
          strokeWidth={1.5}
        />
        Compare
      </button>
      <span aria-hidden="true" className="text-stone">
        |
      </span>
      <button type="button" onClick={handleShare} className={itemClass}>
        {copied ? (
          <Check aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
        ) : (
          <Share2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
        )}
        {copied ? "Link copied" : "Share"}
      </button>
    </div>
  );
}
