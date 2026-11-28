"use client";

import { Check, Plus } from "lucide-react";
import {
  EditField,
  EditSection,
  EditSelect,
  editInputClasses,
} from "@/features/admin/components/edit-vehicle-field";
import { editVehicle, editVehicleFuelOptions } from "@/features/admin/mocks";

// Tab 3 — Specifications, pre-filled from the SAMPLE mock. The installed
// options render as the export's checked chips; "Add Feature" is presentational
// until the vehicle-update contract lands (edit-vehicle-save-bar.tsx TODO).

const { specs } = editVehicle;

export function EditVehicleSpecsPane() {
  return (
    <EditSection
      legend="Technical Specifications & Equipment"
      sectionLabel="Section 03"
      description="Drivetrain, powertrain dimensions, and factory installed options."
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <EditField label="Displacement & Engine Type" htmlFor="edit-engine">
          <input id="edit-engine" name="engine" type="text" defaultValue={specs.engine} className={editInputClasses} />
        </EditField>
        <EditField label="Transmission" htmlFor="edit-transmission">
          <input
            id="edit-transmission"
            name="transmission"
            type="text"
            defaultValue={specs.transmission}
            className={editInputClasses}
          />
        </EditField>
        <EditField label="Drivetrain Architecture" htmlFor="edit-drivetrain">
          <input
            id="edit-drivetrain"
            name="drivetrain"
            type="text"
            defaultValue={specs.drivetrain}
            className={editInputClasses}
          />
        </EditField>
        <EditField label="Power Output" htmlFor="edit-power">
          <input id="edit-power" name="power" type="text" defaultValue={specs.power} className={editInputClasses} />
        </EditField>
        <EditSelect label="Fuel Type" id="edit-fuel" options={editVehicleFuelOptions} defaultValue={specs.fuel} />
        <EditField label="Seating Capacity" htmlFor="edit-seats">
          <input id="edit-seats" name="seats" type="text" defaultValue={specs.seats} className={editInputClasses} />
        </EditField>
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <span className="font-body text-small font-medium text-ink">
          Installed Factory Options &amp; Packages
        </span>
        <ul className="flex flex-wrap items-center gap-2">
          {specs.options.map((option) => (
            <li
              key={option}
              className="flex items-center gap-1.5 rounded-lg bg-stone/40 px-3 py-1.5 font-body text-caption text-ink"
            >
              <Check aria-hidden="true" className="size-4 text-success" strokeWidth={1.5} />
              {option}
            </li>
          ))}
          <li>
            <button
              type="button"
              className="flex items-center gap-1 rounded-lg bg-stone/60 px-3 py-1.5 font-body text-button text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
              Add Feature
            </button>
          </li>
        </ul>
      </div>
    </EditSection>
  );
}
