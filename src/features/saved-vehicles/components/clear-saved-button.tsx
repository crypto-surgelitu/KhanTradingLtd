"use client";

import { Trash2 } from "lucide-react";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";

// TODO(saved-vehicles): clearing the shortlist currently clears localStorage;
// wire to the real saved-list server action (features/vehicles actions) once
// the backend contract lands.

export function ClearSavedButton() {
  const { clearSaved } = useSavedVehicles();

  return (
    <button
      type="button"
      className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-button text-slate transition-colors hover:border-danger hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
      onClick={() => {
        // TODO(saved-vehicles): clear the saved list on the backend once the server contract lands.
        clearSaved();
      }}
    >
      <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
      <span>Clear all saved</span>
    </button>
  );
}
