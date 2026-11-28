"use client";

import { useRef, useState } from "react";
import { CalendarDays, ChevronDown, Download, PlusCircle } from "lucide-react";

// Client leaf for the payments header action row (DESIGN.md Section 8, Admin
// Screen K; docs/design/admin-payments.json): the date-range filter and the
// two header buttons. The export and record actions are presentational until
// the payments actions land from the backend (docs/TASKS.md).

export function PaymentsHeaderActions() {
  const [rangeOpen, setRangeOpen] = useState(false);
  const rangeId = "payments-date-range";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <button
          type="button"
          aria-expanded={rangeOpen}
          aria-controls={rangeId}
          onClick={() => setRangeOpen((open) => !open)}
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-small text-ink shadow-sm transition-colors hover:bg-stone/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <CalendarDays aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
          Oct 1 – Oct 31, 2024
          <ChevronDown aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        </button>
        {rangeOpen ? (
          <div
            id={rangeId}
            className="absolute right-0 top-full z-30 mt-2 flex w-64 flex-col gap-3 rounded-md border border-stone bg-white p-4 shadow-md"
          >
            <div className="flex flex-col gap-1">
              <label htmlFor="payments-range-from" className="font-body text-small font-medium text-ink">
                From
              </label>
              <input
                id="payments-range-from"
                type="date"
                defaultValue="2024-10-01"
                className="h-11 rounded-sm border border-stone bg-white px-3 font-body text-small text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="payments-range-to" className="font-body text-small font-medium text-ink">
                To
              </label>
              <input
                id="payments-range-to"
                type="date"
                defaultValue="2024-10-31"
                className="h-11 rounded-sm border border-stone bg-white px-3 font-body text-small text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
            </div>
            <button
              type="button"
              onClick={() => setRangeOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-sm bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Apply
            </button>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Download aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
        Export CSV
      </button>

      <button
        type="button"
        className="inline-flex h-11 items-center gap-2 rounded-sm bg-ink px-6 font-body text-button text-white shadow-sm transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <PlusCircle aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        Record Payment / Receipt
      </button>
    </div>
  );
}
