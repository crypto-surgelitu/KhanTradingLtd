"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveVehicle, unsaveVehicle } from "@/features/vehicles/actions";
import { useToast } from "@/components/shared/toast-provider";

// Wired to the Phase C1 backend (src/features/vehicles/actions.ts). The
// initial saved state is rendered from the server (pages pass it from
// getSavedVehicles); toggles are optimistic and confirmed with
// router.refresh(), and any typed error is surfaced verbatim — UNAUTHORIZED
// arrives as "Please log in to save vehicles." (Phase B1 error mapping on a
// card: message in a toast, since a card hosts no banner).

type FavouriteToggleButtonProps = {
  vehicleId: string;
  vehicleLabel: string;
  initialSaved?: boolean;
  className?: string;
};

export function FavouriteToggleButton({
  vehicleId,
  vehicleLabel,
  initialSaved = false,
  className,
}: FavouriteToggleButtonProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setSaved(initialSaved);
  }, [initialSaved]);

  const handleToggle = async () => {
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

  return (
    <Button
      type="button"
      variant="iconLight"
      size="icon"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${vehicleLabel} from saved vehicles` : `Save ${vehicleLabel}`}
      disabled={pending}
      onClick={() => void handleToggle()}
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
