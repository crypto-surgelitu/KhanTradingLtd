// DESIGN.md Section 8, Admin Screen K tabs and quick status filters
// (docs/design/admin-payments.json): All Payments & Receipts, Asset Financing
// Pipeline and Unmatched Feed, with the status pill row. Rendered in the
// design's shown state (All tab active); tab switching lands with the
// payments query contract (docs/TASKS.md).

const tabs = [
  { label: "All Payments & Receipts", count: "(34)", active: true, badge: false },
  { label: "Asset Financing Pipeline", count: "(6)", active: false, badge: false },
  { label: "Unmatched Feed", count: "2", active: false, badge: true },
] as const;

const statusFilters = [
  { label: "All (34)", active: true },
  { label: "Confirmed (28)", active: false },
  { label: "Pending (4)", active: false },
  { label: "Refunded (2)", active: false },
] as const;

export function PaymentsToolbarTabs() {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <div
        role="tablist"
        aria-label="Payments views"
        className="flex flex-wrap items-center gap-2 rounded-md bg-ivory p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={tab.active}
            className={
              tab.active
                ? "rounded-sm bg-white px-4 py-1.5 font-body text-small font-medium text-ink shadow-sm"
                : "rounded-sm px-4 py-1.5 font-body text-small font-medium text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            }
          >
            {tab.label}{" "}
            {tab.badge ? (
              <span className="ml-1 rounded-full bg-champagne px-1.5 py-0.5 font-body text-caption font-semibold text-ink">
                {tab.count}
              </span>
            ) : (
              <span className={`ml-1 font-normal ${tab.active ? "text-slate" : "text-mist"}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto">
        {statusFilters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            className={
              filter.active
                ? "whitespace-nowrap rounded-full bg-ink px-3 py-1 font-body text-caption font-medium text-white"
                : "whitespace-nowrap rounded-full bg-ivory px-3 py-1 font-body text-caption font-medium text-slate transition-colors hover:bg-stone/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            }
          >
            {filter.label}
          </button>
        ))}
      </div>
    </div>
  );
}
