"use client";

import Link from "next/link";
import { ListPlus, MessageCircle, PlusCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";


// DESIGN.md Screen B dashboard heading block: location caption, H1, welcome
// copy, date-range chips and the quick actions.

export type DashboardRange = "today" | "month";

type DashboardToolbarProps = {
  dateLabel: string;
  range: DashboardRange;
  onRangeChange: (range: DashboardRange) => void;
};

export function DashboardToolbar({
  dateLabel,
  range,
  onRangeChange,
}: DashboardToolbarProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 font-body text-small text-mist">
            Nairobi HQ Showroom <span aria-hidden="true">•</span> Operational
            Command
          </p>
          <h1 className="font-heading text-h1 lg:text-h1-lg">Dashboard</h1>
          <p className="max-w-2xl font-body text-body text-slate">
            Enquiry and viewing activity for the selected range; inventory and
            arrival cards show current status.
          </p>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Date range">
          <button
            type="button"
            aria-pressed={range === "today"}
            onClick={() => onRangeChange("today")}
            className={
              range === "today"
                ? "min-h-11 rounded-full bg-ink px-4 font-body text-small font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                : "min-h-11 rounded-full border border-stone bg-white px-4 font-body text-small font-medium text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            }
          >
            {dateLabel}
          </button>
          <button
            type="button"
            aria-pressed={range === "month"}
            onClick={() => onRangeChange("month")}
            className={
              range === "month"
                ? "min-h-11 rounded-full bg-ink px-4 font-body text-small font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                : "min-h-11 rounded-full border border-stone bg-white px-4 font-body text-small font-medium text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            }
          >
            This Month
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/staff/enquiries"
          className={buttonVariants({ variant: "secondary" })}
        >
          <MessageCircle aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
          View enquiries
        </Link>
        <Link href="/staff/deals" className={buttonVariants({ variant: "secondary" })}>
          <ListPlus aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
          New deal
        </Link>
        <Link
          href="/staff/add-vehicle"
          className={buttonVariants({ variant: "primary" })}
        >
          <PlusCircle aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
          Add vehicle
        </Link>
      </div>
    </div>
  );
}
