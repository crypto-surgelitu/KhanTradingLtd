"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { paymentPageSizeOptions } from "@/features/admin/components/payments-mocks";

// Client leaf for the payments table pagination footer (DESIGN.md Section 8,
// Admin Screen K; docs/design/admin-payments.json): result range, rows-per-page
// selector and the previous / numbered / next controls. Paging is not wired
// yet (presentational); the payments query contract lands in docs/TASKS.md.

const PAGES = [1, 2, 3, 4, 5] as const;

export function PaymentsPagination() {
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<string>(paymentPageSizeOptions[0]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 bg-ivory/60 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-body text-caption text-slate">
          Showing <span className="font-medium text-ink">1 to 7</span> of{" "}
          <span className="font-medium text-ink">34</span> payments
        </p>
        <span aria-hidden="true" className="h-3 w-px bg-stone" />
        <label
          htmlFor="payments-page-size"
          className="flex items-center gap-1 font-body text-caption text-slate"
        >
          Rows per page:
          <select
            id="payments-page-size"
            value={pageSize}
            onChange={(event) => setPageSize(event.target.value)}
            className="cursor-pointer rounded-sm border border-stone bg-white px-2 py-1 font-body text-caption text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {paymentPageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <nav aria-label="Payments pagination" className="flex items-center gap-1">
        <button
          type="button"
          disabled={page === 1}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          aria-label="Previous page"
          className="flex size-11 items-center justify-center rounded-sm text-slate transition-colors hover:bg-white hover:text-ink disabled:opacity-40 lg:size-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
        {PAGES.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            aria-current={page === pageNumber ? "page" : undefined}
            onClick={() => setPage(pageNumber)}
            className={
              page === pageNumber
                ? "flex size-11 items-center justify-center rounded-sm bg-ink font-body text-caption font-semibold text-white lg:size-10"
                : "flex size-11 items-center justify-center rounded-sm font-body text-caption font-medium text-slate transition-colors hover:bg-white hover:text-ink lg:size-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            }
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          disabled={page === PAGES.length}
          onClick={() => setPage((current) => Math.min(PAGES.length, current + 1))}
          aria-label="Next page"
          className="flex size-11 items-center justify-center rounded-sm text-slate transition-colors hover:bg-white hover:text-ink disabled:opacity-40 lg:size-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </nav>
    </div>
  );
}
