"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";
import { useToast } from "@/components/shared/toast-provider";

// Clears the saved shortlist (Phase D2 pivot): the list is the frontend-only
// localStorage summary store, so clearing is one hook call.

export function ClearSavedButton() {
  const { savedVehicles, clearSavedVehicles } = useSavedVehicles();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  const handleClear = () => {
    if (pending || savedVehicles.length === 0) return;

    setPending(true);
    clearSavedVehicles();
    showToast("Saved vehicles cleared", "removed");
    setPending(false);
  };

  return (
    <button
      type="button"
      disabled={pending || savedVehicles.length === 0}
      className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-button text-slate transition-colors hover:border-danger hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98 disabled:pointer-events-none disabled:opacity-50"
      onClick={handleClear}
    >
      <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
      <span>Clear all saved</span>
    </button>
  );
}
