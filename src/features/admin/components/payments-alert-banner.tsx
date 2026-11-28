import { AlertTriangle, ArrowRight } from "lucide-react";

// DESIGN.md Section 8, Admin Screen K operational alert (docs/design/
// admin-payments.json): unmatched banking credits awaiting manual deal
// allocation. The review action is presentational until the unmatched-feed
// flow lands from the backend (docs/TASKS.md).

export function PaymentsAlertBanner() {
  return (
    <section
      aria-label="Unmatched banking credits"
      className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-md bg-champagne-tint p-4 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-champagne/20"
        >
          <AlertTriangle className="size-4 text-champagne-dark" strokeWidth={1.5} />
        </span>
        <div>
          <p className="font-body text-small font-medium text-ink">
            2 unmatched banking credits detected via Stanbic RTGS Direct API feed.
          </p>
          <p className="font-body text-caption text-slate">
            Inflows of KSh 2,500,000 and KSh 1,300,000 require manual deal contract allocation.
          </p>
        </div>
      </div>
      <button
        type="button"
        className="inline-flex min-h-11 shrink-0 items-center gap-1 font-body text-eyebrow uppercase text-champagne-dark transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Review &amp; Assign to Deal
        <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </button>
    </section>
  );
}
