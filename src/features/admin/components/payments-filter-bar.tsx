"use client";

import { useState } from "react";
import { FilterX, Search } from "lucide-react";
import { paymentMethodOptions, paymentStatusOptions } from "@/features/admin/components/payments-mocks";

// Client leaf for the payments search and filter toolbar (DESIGN.md Section 8,
// Admin Screen K; docs/design/admin-payments.json): free-text search, payment
// method and status selects, and Clear Filters. Filtering is not wired yet
// (presentational); the payments query contract lands in docs/TASKS.md.

const ALL_METHODS = paymentMethodOptions[0];
const ALL_STATUSES = paymentStatusOptions[0];

export function PaymentsFilterBar() {
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState<string>(ALL_METHODS);
  const [status, setStatus] = useState<string>(ALL_STATUSES);

  return (
    <section
      aria-label="Payments filters"
      className="grid grid-cols-1 gap-3 md:grid-cols-12"
    >
      <div className="relative flex items-center md:col-span-5">
        <label htmlFor="payments-search" className="sr-only">
          Search payments
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 size-5 text-mist"
          strokeWidth={1.5}
        />
        <input
          id="payments-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by receipt #, customer name, deal ref, or chassis..."
          className="h-11 w-full rounded-sm border border-stone bg-white pl-10 pr-4 font-body text-small text-ink shadow-sm placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
      </div>

      <div className="md:col-span-3">
        <label htmlFor="payments-method" className="sr-only">
          Payment method
        </label>
        <select
          id="payments-method"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          className="h-11 w-full cursor-pointer rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {paymentMethodOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <label htmlFor="payments-status" className="sr-only">
          Status
        </label>
        <select
          id="payments-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 w-full cursor-pointer rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {paymentStatusOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-end md:col-span-2">
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setMethod(ALL_METHODS);
            setStatus(ALL_STATUSES);
          }}
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm border border-stone bg-white px-4 font-body text-small text-slate shadow-sm transition-colors hover:bg-stone/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <FilterX aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Clear Filters
        </button>
      </div>
    </section>
  );
}
