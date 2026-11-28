"use client";

import { useId, useState } from "react";
import { Banknote } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// Sidebar "Finance options" disclosure. The export opens an alert with
// indicative terms; here it expands an inline panel so the figures stay on
// the page and keyboard reachable.

type VehicleFinanceOptionsProps = {
  label: string;
  title: string;
  lines: readonly string[];
  footnote: string;
};

export function VehicleFinanceOptions({
  label,
  title,
  lines,
  footnote,
}: VehicleFinanceOptionsProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={buttonVariants({ variant: "link", size: "link" }) + " font-body text-small"}
      >
        {label}
      </button>
      {open ? (
        <div
          id={panelId}
          className="mt-2 flex flex-col gap-1 rounded-sm border border-stone bg-ivory p-3"
        >
          <p className="flex items-center gap-1.5 font-body text-caption font-semibold text-ink">
            <Banknote aria-hidden="true" className="size-4 text-champagne" strokeWidth={1.5} />
            {title}
          </p>
          <ul className="flex flex-col gap-0.5">
            {lines.map((line) => (
              <li key={line} className="font-body text-caption text-slate">
                {line}
              </li>
            ))}
          </ul>
          <p className="font-body text-caption text-mist">{footnote}</p>
        </div>
      ) : null}
    </div>
  );
}
