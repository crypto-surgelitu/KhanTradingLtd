"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Heart, Scale, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { saveVehicle, unsaveVehicle } from "@/features/vehicles/actions";
import {
  MAX_COMPARE_VEHICLES,
  useCompareVehicles,
} from "@/hooks/use-compare-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Sidebar utility bar (save, compare, share) — Phase C2 wiring. Save goes to
// the backend saved-vehicles actions (same optimistic + toast + refresh
// pattern as favourite-toggle-button; UNAUTHORIZED surfaces verbatim), and
// Compare toggles the frontend-only compare list (Phase C1 contract).

type VehicleQuickActionsProps = {
  vehicleId: string;
  initialSaved?: boolean;
};

export function VehicleQuickActions({
  vehicleId,
  initialSaved = false,
}: VehicleQuickActionsProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { isCompared, toggleCompare } = useCompareVehicles();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const compared = isCompared(vehicleId);

  useEffect(() => {
    setSaved(initialSaved);
  }, [initialSaved]);

  const handleSaveToggle = async () => {
    if (pending) return;

    const next = !saved;
    setSaved(next);
    setPending(true);

    try {
      const result = next
        ? await saveVehicle(vehicleId)
        : await unsaveVehicle(vehicleId);

      if (!result.ok) {
        setSaved(!next);
        showToast(result.error.message, "removed");
      } else {
        showToast(
          next ? "Added to Saved Vehicles" : "Removed from Saved Vehicles",
          next ? "saved" : "removed",
        );
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setSaved(!next);
      showToast(
        next
          ? "The vehicle could not be saved. Please try again."
          : "The vehicle could not be removed. Please try again.",
        "removed",
      );
    } finally {
      setPending(false);
    }
  };

  const handleCompareToggle = () => {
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
        disabled={pending}
        onClick={() => void handleSaveToggle()}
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
