"use client";

import { BadgeCheck, Stars } from "lucide-react";
import {
  EditField,
  EditSection,
  EditSelect,
  editInputClasses,
} from "@/features/admin/components/edit-vehicle-field";
import { editVehicle, editVehicleBodyStyleOptions } from "@/features/admin/mocks";

// Tab 1 — Basic Info. Pre-filled from the SAMPLE mock so the edit screen shows
// the existing listing (never a blank form). Uncontrolled inputs with
// defaultValue; submission wiring stays in edit-vehicle-save-bar.tsx.

const { basic } = editVehicle;

export function EditVehicleBasicPane() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <EditSection
        legend="Core Classification"
        sectionLabel="Section 01"
        description="Essential manufacturer and model designation parameters for Kenyan registry."
        className="lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <EditField label="Make" htmlFor="edit-make">
            <input id="edit-make" name="make" type="text" defaultValue={basic.make} className={editInputClasses} />
          </EditField>
          <EditField label="Model" htmlFor="edit-model">
            <input id="edit-model" name="model" type="text" defaultValue={basic.model} className={editInputClasses} />
          </EditField>
          <EditField label="Trim / Variant" htmlFor="edit-trim">
            <input id="edit-trim" name="trim" type="text" defaultValue={basic.trim} className={editInputClasses} />
          </EditField>
          <EditField label="Model Year" htmlFor="edit-year">
            <input id="edit-year" name="year" type="number" defaultValue={basic.year} className={editInputClasses} />
          </EditField>
          <EditSelect
            label="Body Style"
            id="edit-body-style"
            options={editVehicleBodyStyleOptions}
            defaultValue={basic.bodyStyle}
          />
          <EditField label="Exterior Color Specification" htmlFor="edit-colour">
            <input id="edit-colour" name="colour" type="text" defaultValue={basic.colour} className={editInputClasses} />
          </EditField>
        </div>
        <EditField
          label="Editorial Description & Curated Story"
          htmlFor="edit-description"
          hint="Highlighted on listing overview, PDF spec sheets, and WhatsApp catalogs."
        >
          <textarea
            id="edit-description"
            name="description"
            rows={5}
            defaultValue={basic.description}
            className="w-full rounded-sm border border-stone bg-white px-4 py-3 font-body text-small text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
        </EditField>
      </EditSection>

      <div className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-4 rounded-md bg-white p-6 shadow-sm">
          <legend className="w-full font-heading text-h3 text-ink">Mileage &amp; Verification</legend>
          <EditField label="Odometer Reading (KM)" htmlFor="edit-odometer">
            <div className="relative">
              <input
                id="edit-odometer"
                name="odometer"
                type="text"
                defaultValue={basic.odometer}
                className="h-12 w-full rounded-sm border border-stone bg-white px-4 pr-12 font-heading text-price text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 top-1/2 -translate-y-1/2 font-body text-eyebrow uppercase text-mist"
              >
                KM
              </span>
            </div>
          </EditField>
          <div className="flex flex-col gap-1.5 rounded-lg bg-ivory p-4">
            <div className="flex items-center justify-between font-body text-caption font-medium text-ink">
              <span>Provenance Audit</span>
              <span className="flex items-center gap-1 text-success">
                <BadgeCheck aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Verified Genuine
              </span>
            </div>
            <p className="font-body text-caption text-slate">{basic.provenanceNote}</p>
          </div>
        </fieldset>

        <div className="flex flex-col gap-4 rounded-md bg-graphite p-6 text-white shadow-sm">
          <div className="flex items-center gap-2 text-champagne">
            <Stars aria-hidden="true" className="size-5" strokeWidth={1.5} />
            <span className="font-body text-eyebrow uppercase">Showroom Positioning</span>
          </div>
          <p className="font-body text-small text-mist">{basic.bayNote}</p>
          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-body text-caption">
            <span className="text-slate">Lead Sales Associate</span>
            <span className="font-medium text-white">{basic.associate}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
