"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

// DESIGN.md Section 8 Admin Screen E tab strip (Enquiries / Reservations /
// Vehicle Requests). Small interactive leaf: only the active tab panel is
// swapped here; each panel is rendered by the server page and passed in.

const tabs = [
  { id: "enquiries", label: "Enquiries" },
  { id: "reservations", label: "Reservations" },
  { id: "requests", label: "Vehicle Requests", icon: true },
] as const;

type TabId = (typeof tabs)[number]["id"];

type EnquiriesTabsProps = {
  toolbar?: React.ReactNode;
  panels: Record<TabId, React.ReactNode>;
};

export function EnquiriesTabs({ toolbar, panels }: EnquiriesTabsProps) {
  const [active, setActive] = useState<TabId>("enquiries");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone">
        <div
          role="tablist"
          aria-label="Enquiry sections"
          className="flex items-center gap-1"
        >
        {tabs.map((tab) => {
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
              {"icon" in tab && tab.icon ? (
                <Search
                  aria-hidden="true"
                  className={cn("size-5", selected ? "text-champagne-dark" : "text-mist")}
                  strokeWidth={1.5}
                />
              ) : null}
              <span>{tab.label}</span>
            </button>
          );
        })}
        </div>
      </div>

      {toolbar ? <div className="pt-6">{toolbar}</div> : null}

      {tabs.map((tab) => (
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
