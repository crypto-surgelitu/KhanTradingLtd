"use client";

import { useState } from "react";
import { Banknote, Images, Info, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { editVehicle } from "@/features/admin/mocks";

// Tab controller and form wrapper for the Admin Edit Vehicle screen (export:
// four tab pills, Image Management active by default). Panes and the sticky
// action footer arrive as props so each keeps its own leaf.

type TabId = "basic" | "pricing" | "specifications" | "images";

const tabs: { id: TabId; label: string; icon: typeof Info }[] = [
  { id: "basic", label: "Basic Info", icon: Info },
  { id: "pricing", label: "Pricing & Costing", icon: Banknote },
  { id: "specifications", label: "Specifications", icon: SlidersHorizontal },
  { id: "images", label: "Image Management", icon: Images },
];

function tabClasses(active: boolean) {
  return cn(
    "flex shrink-0 items-center gap-2 rounded-sm px-4 py-2.5 font-body text-button transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    active ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink",
  );
}

export function EditVehicleTabs({
  basic,
  pricing,
  specifications,
  images,
  footer,
}: {
  basic: React.ReactNode;
  pricing: React.ReactNode;
  specifications: React.ReactNode;
  images: React.ReactNode;
  footer: React.ReactNode;
}) {
  const [active, setActive] = useState<TabId>("images");

  const panes: Record<TabId, React.ReactNode> = { basic, pricing, specifications, images };

  return (
    <form className="flex flex-col gap-6" noValidate>
      <div
        role="tablist"
        aria-label="Vehicle editing sections"
        className="flex w-full max-w-3xl items-center gap-1 overflow-x-auto rounded-md bg-stone/40 p-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`edit-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`edit-tabpane-${tab.id}`}
              onClick={() => setActive(tab.id)}
              className={tabClasses(isActive)}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
              <span>{tab.label}</span>
              {tab.id === "images" ? (
                <span className="rounded-full bg-champagne-tint px-1.5 py-0.5 font-body text-caption font-semibold text-champagne-dark">
                  {editVehicle.slotsUsed}/{editVehicle.slotsTotal}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`edit-tabpane-${tab.id}`}
          aria-labelledby={`edit-tab-${tab.id}`}
          hidden={active !== tab.id}
        >
          <div className="flex flex-col gap-6">{panes[tab.id]}</div>
        </div>
      ))}

      {footer}
    </form>
  );
}
