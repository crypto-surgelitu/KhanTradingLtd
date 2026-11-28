"use client";

import { useState } from "react";
import { Download, Filter, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { enquiriesFilterOptions } from "@/features/admin/components/enquiries-mocks";

// DESIGN.md Section 8 Admin Screen E filter toolbar. Controls are presentational
// native elements — TODO(KHANS TRADING Ltd / backend): wire search, filters,
// CSV export and the new-request action to the enquiries contracts in
// docs/TASKS.md.

const selectClasses =
  "h-11 w-full appearance-none rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm transition-colors hover:border-slate/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

type SelectFieldProps = {
  id: string;
  label: string;
  options: string[];
  selected?: string;
};

function SelectField({ id, label, options, selected }: SelectFieldProps) {
  return (
    <div className="relative w-full min-w-40 sm:w-auto">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select id={id} defaultValue={selected ?? options[0]} className={selectClasses}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

export function EnquiriesToolbar() {
  const [unmatchedOnly, setUnmatchedOnly] = useState(false);

  return (
    <section
      aria-label="Search and filters"
      className="flex flex-col gap-4 rounded-md border border-stone bg-white p-4 shadow-sm xl:flex-row xl:items-center xl:justify-between"
    >
      <div className="flex flex-1 flex-wrap items-center gap-3">
        <div className="relative w-full min-w-64 max-w-md flex-1">
          <label htmlFor="enquiries-search" className="sr-only">
            Search enquiries and vehicle requests
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-mist"
            strokeWidth={1.5}
          />
          <input
            id="enquiries-search"
            type="search"
            placeholder="Search by customer name, phone, make, model..."
            className="h-11 w-full rounded-sm border border-stone bg-ivory pl-10 pr-3 font-body text-small text-ink placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
        </div>

        <SelectField
          id="enquiries-status"
          label="Filter by status"
          options={enquiriesFilterOptions.status}
          selected={enquiriesFilterOptions.statusSelected}
        />
        <SelectField
          id="enquiries-budget"
          label="Filter by budget"
          options={enquiriesFilterOptions.budget}
        />
        <SelectField
          id="enquiries-timeline"
          label="Filter by timeline"
          options={enquiriesFilterOptions.timeline}
        />

        <button
          type="button"
          aria-pressed={unmatchedOnly}
          onClick={() => setUnmatchedOnly((value) => !value)}
          className={cn(
            "flex h-11 items-center gap-1.5 rounded-sm border border-dashed px-3 font-body text-small transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
            unmatchedOnly
              ? "border-ink bg-champagne-tint text-ink"
              : "border-stone bg-ivory text-slate hover:border-ink hover:text-ink",
          )}
        >
          <Filter aria-hidden="true" className="size-5 text-champagne-dark" strokeWidth={1.5} />
          Unmatched Only
          <span className="rounded-sm bg-champagne-tint px-1.5 py-0.5 font-body text-caption font-semibold text-champagne-dark">
            {enquiriesFilterOptions.unmatchedCount}
          </span>
        </button>
      </div>

      {/* TODO(KHANS TRADING Ltd / backend): export and create actions wired with the enquiries actions contract. */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:h-12"
        >
          <Download aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Export CSV
        </button>
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-sm bg-ink px-5 font-body text-button text-white shadow-sm transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98 lg:h-12"
        >
          <Plus aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          New Vehicle Request
        </button>
      </div>
    </section>
  );
}
