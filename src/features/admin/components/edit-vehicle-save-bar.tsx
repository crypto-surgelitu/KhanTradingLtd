"use client";

import { useState } from "react";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

// Sticky operational action footer for the Admin Edit Vehicle screen (export:
// unsaved-changes indicator + Discard / Save as Draft / Save & Update Listing).
// Client leaf so the save/cancel loading state is real UI state.
// TODO(KHANS TRADING Ltd / backend): wire Discard / Save as Draft / Save &
// Update Listing to the vehicle update server action in
// features/vehicles/actions.ts (docs/TASKS.md). Until then the buttons only
// move the local loading state below — nothing is persisted anywhere.

const pendingEdits = 3; // SAMPLE demo state from the export.
const autosavedAt = "14:32"; // SAMPLE demo state from the export.

export function EditVehicleSaveBar() {
  const [saveState, setSaveState] = useState<"idle" | "saving" | "draft">("idle");

  return (
    <div className="sticky bottom-0 z-40 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone bg-white/95 px-4 py-4 shadow-md backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-champagne motion-safe:animate-pulse" />
          <span className="font-body text-small text-ink">
            Unsaved Changes:{" "}
            <span className="font-semibold text-champagne-dark">{pendingEdits} modifications pending</span>
          </span>
        </div>
        <span aria-hidden="true" className="hidden text-stone sm:inline">
          |
        </span>
        <span className="hidden font-body text-caption text-mist sm:inline">
          Autosaved to local cache at {autosavedAt}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="link" className="px-4 text-slate">
          Discard Changes
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="border-stone bg-white text-ink hover:bg-stone/60 hover:text-ink"
          disabled={saveState !== "idle"}
          onClick={() => setSaveState("draft")}
        >
          {saveState === "draft" ? "Saving draft…" : "Save as Draft"}
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={saveState !== "idle"}
          onClick={() => setSaveState("saving")}
        >
          <CheckCircle aria-hidden="true" className="mr-2 size-5 text-champagne" strokeWidth={1.5} />
          {saveState === "saving" ? "Saving…" : "Save & Update Listing"}
        </Button>
      </div>
    </div>
  );
}
