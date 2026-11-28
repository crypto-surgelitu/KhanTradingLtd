"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { editVehicle } from "@/features/admin/mocks";

// Summary-card switches (export: Website Visibility + Featured Showroom).
// Client leaf so the switch state is real UI state; persistence waits for the
// TODO(KHANS TRADING Ltd / backend) vehicle-update action wiring.

function switchClasses(on: boolean) {
  return cn(
    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    on ? "bg-ink" : "bg-stone",
  );
}

function knobClasses(on: boolean) {
  return cn(
    "pointer-events-none mt-0.5 inline-block h-5 w-5 rounded-full bg-white shadow-sm transition duration-200 ease-in-out",
    on ? "translate-x-5" : "translate-x-0.5",
  );
}

export function EditVehicleVisibilityToggles() {
  const [visible, setVisible] = useState(true);
  const [featured, setFeatured] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-6 border-t border-stone pt-4 xl:border-t-0 xl:pt-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          aria-label="Website visibility"
          onClick={() => setVisible((value) => !value)}
          className={switchClasses(visible)}
        >
          <span aria-hidden="true" className={knobClasses(visible)} />
        </button>
        <div className="flex flex-col">
          <span className="font-body text-caption font-medium text-ink">Website Visibility</span>
          <span className="font-body text-caption font-medium text-success">
            {visible ? editVehicle.visibilityLabel : "Hidden · Draft"}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3 border-l border-stone pl-6">
        <button
          type="button"
          role="switch"
          aria-checked={featured}
          aria-label="Featured showroom placement"
          onClick={() => setFeatured((value) => !value)}
          className={cn(switchClasses(featured), featured && "bg-champagne")}
        >
          <span aria-hidden="true" className={knobClasses(featured)} />
        </button>
        <div className="flex flex-col">
          <span className="font-body text-caption font-medium text-ink">Featured Showroom</span>
          <span className="font-body text-caption font-medium text-champagne-dark">
            {featured ? editVehicle.featuredLabel : "Standard Listing"}
          </span>
        </div>
      </div>
    </div>
  );
}
