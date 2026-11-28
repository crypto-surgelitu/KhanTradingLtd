"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { enquiriesTabs } from "@/features/admin/components/enquiries-mocks";

// DESIGN.md Section 8 Admin Screen E tab strip (Enquiries / Reservations /
// Vehicle Requests). Small interactive leaf: only the active tab panel is
// swapped here; each panel is rendered by the server page and passed in.

type TabId = (typeof enquiriesTabs)[number]["id"];

type EnquiriesTabsProps = {
  toolbar?: React.ReactNode;
  panels: Record<TabId, React.ReactNode>;
};

export function EnquiriesTabs({ toolbar, panels }: EnquiriesTabsProps) {
  const [active, setActive] = useState<TabId>("requests");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone">
        <div
          role="tablist"
          aria-label="Enquiry sections"
          className="flex items-center gap-1"
        >
        {enquiriesTabs.map((tab) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`enquiries-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`enquiries-panel-${tab.id}`}
              onClick={() => setActive(tab.id)}
              className={cn(
                "-mb-px flex min-h-11 items-center gap-2 border-b-2 px-4 py-3 font-body text-small transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                selected
                  ? "border-champagne font-button text-ink"
                  : "border-transparent text-slate hover:text-ink",
              )}
            >
              {tab.icon ? (
                <Search
                  aria-hidden="true"
                  className={cn("size-5", selected ? "text-champagne-dark" : "text-mist")}
                  strokeWidth={1.5}
                />
              ) : null}
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-body text-caption",
                  selected ? "bg-ink font-semibold text-white" : "bg-stone/70 text-slate",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
        </div>
        <p className="hidden pb-2 font-body text-caption text-mist sm:block">
          Showing requests from direct showroom &amp; digital concierge
        </p>
      </div>

      {toolbar ? <div className="pt-6">{toolbar}</div> : null}

      {enquiriesTabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`enquiries-panel-${tab.id}`}
          aria-labelledby={`enquiries-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="pt-6"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
