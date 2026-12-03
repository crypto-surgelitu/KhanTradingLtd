"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { unsaveVehicle } from "@/features/vehicles/actions";
import { useToast } from "@/components/shared/toast-provider";

// Clears the visitor's saved shortlist (Phase C2 wiring): each saved id is
// removed through unsaveVehicle (features/vehicles/actions.ts) — there is no
// bulk-clear action, so the list is cleared one row at a time. Typed errors
// surface verbatim (UNAUTHORIZED arrives as "Please log in to save
// vehicles."); success refreshes the server-rendered list.

export function ClearSavedButton({ vehicleIds }: { vehicleIds: string[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  const handleClear = async () => {
    if (pending || vehicleIds.length === 0) return;

    setPending(true);

    try {
      const results = await Promise.all(vehicleIds.map((id) => unsaveVehicle(id)));
      const failure = results.find((result) => !result.ok);

      if (failure && !failure.ok) {
        showToast(failure.error.message, "removed");
      } else {
        showToast("Saved vehicles cleared", "removed");
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      showToast("Saved vehicles could not be cleared. Please try again.", "removed");
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      disabled={pending || vehicleIds.length === 0}
      className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-button text-slate transition-colors hover:border-danger hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98 disabled:pointer-events-none disabled:opacity-50"
      onClick={() => void handleClear()}
    >
      <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
      <span>{pending ? "Clearing..." : "Clear all saved"}</span>
    </button>
  );
}
