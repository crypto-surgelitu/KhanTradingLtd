"use client";

import { useState } from "react";
import { Check, Heart, Scale, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Sidebar utility bar (save, compare, share). Save persists per vehicle id to
// localStorage via useSavedVehicles (TODO(saved-vehicles): replace with backend
// server action persistence when features/vehicles actions land).

type VehicleQuickActionsProps = {
  vehicleId: string;
};

export function VehicleQuickActions({ vehicleId }: VehicleQuickActionsProps) {
  const { isSaved, toggleSaved } = useSavedVehicles();
  const { showToast } = useToast();
  const saved = isSaved(vehicleId);
  const [compared, setCompared] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSaveToggle = () => {
    // Announce the resulting state before the hook re-renders.
    showToast(
      saved ? "Removed from Saved Vehicles" : "Added to Saved Vehicles",
      saved ? "removed" : "saved",
    );
    toggleSaved(vehicleId);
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
        onClick={() => setCompared((value) => !value)}
        className={cn(itemClass, compared && "text-ink")}
      >
        <Scale aria-hidden="true" className="size-5" strokeWidth={1.5} />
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
