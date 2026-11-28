"use client";

import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EditField,
  EditSection,
  EditSelect,
} from "@/features/admin/components/edit-vehicle-field";
import { editVehicle, editVehiclePolicyOptions } from "@/features/admin/mocks";

// Tab 2 — Pricing & Costing, pre-filled from the SAMPLE mock. The cost
// breakdown mirrors DESIGN.md 7.4: costing and profit data belongs to
// Owner / Manager / Accounts only, enforced by RLS on the real data (the UI
// merely renders what the contract returns). No submit logic here.

const { pricing } = editVehicle;

function MoneyField({
  label,
  id,
  defaultValue,
  readOnly = false,
  tone = "ink",
  hint,
}: {
  label: string;
  id: string;
  defaultValue: string;
  readOnly?: boolean;
  tone?: "ink" | "danger" | "slate";
  hint?: string;
}) {
  const toneClass =
    tone === "danger" ? "text-danger" : tone === "slate" ? "text-slate" : "text-ink";
  return (
    <EditField label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 font-body text-eyebrow uppercase text-mist"
        >
          KSH
        </span>
        <input
          id={id}
          name={id}
          type="text"
          readOnly={readOnly}
          aria-readonly={readOnly}
          defaultValue={defaultValue}
          className={`h-12 w-full rounded-sm border border-stone pl-12 pr-4 font-heading text-price shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            readOnly ? "cursor-not-allowed bg-stone/40 text-slate" : `bg-white ${toneClass}`
          }`}
        />
      </div>
    </EditField>
  );
}

export function EditVehiclePricingPane() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <EditSection
        legend="Pricing Strategy & Margins"
        sectionLabel="Section 02"
        description="Commercial thresholds, duty breakdown, and internal floor prices."
        className="lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <MoneyField label="Showroom Asking Price (KES)" id="edit-asking" defaultValue={pricing.asking} />
          <MoneyField
            label="Walkaway Floor Price (Internal Only)"
            id="edit-floor"
            defaultValue={pricing.floor}
            tone="danger"
            hint="Sales staff cannot accept offers under floor without MD signature."
          />
          <MoneyField
            label="Total Landed Cost (CIF + Port + KRA)"
            id="edit-landed"
            defaultValue={pricing.landed}
            readOnly
          />
          <EditSelect
            label="Negotiation Policy"
            id="edit-policy"
            options={editVehiclePolicyOptions}
            defaultValue={pricing.policy}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-6 rounded-md bg-champagne-tint/40 p-6">
          <div>
            <span className="font-body text-eyebrow uppercase text-champagne-dark">
              Projected Gross Yield
            </span>
            <div className="mt-0.5 font-heading text-display text-ink">{pricing.yieldPct}</div>
            <span className="font-body text-caption text-slate">{pricing.marginAtAsking}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-body text-caption text-slate">At Floor Price</span>
            <span className="font-heading text-h3 text-ink">{pricing.floorAmount}</span>
            <span className="font-body text-caption font-medium text-warning">{pricing.floorMarginPct}</span>
          </div>
        </div>
      </EditSection>

      <fieldset className="flex flex-col gap-4 rounded-md bg-white p-6 shadow-sm">
        <legend className="w-full font-heading text-h3 text-ink">Cost Breakdown Ledger</legend>
        <dl className="flex flex-col divide-y divide-stone font-body text-small">
          {pricing.costLines.map((line) => (
            <div key={line.label} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate">{line.label}</dt>
              <dd className="font-medium text-ink">{line.amount}</dd>
            </div>
          ))}
        </dl>
        <Button type="button" variant="secondary" className="h-10">
          <ReceiptText aria-hidden="true" className="mr-2 size-4" strokeWidth={1.5} />
          View Full Costing Audit
        </Button>
      </fieldset>
    </div>
  );
}
