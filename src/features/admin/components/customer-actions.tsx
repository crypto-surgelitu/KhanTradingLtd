"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, MoreVertical } from "lucide-react";

export function CustomerActions({
  customerId,
  compact = false,
}: {
  customerId: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Customer actions"
        aria-expanded={open}
        aria-controls="customer-actions-menu"
        onClick={() => setOpen((current) => !current)}
        className={
          compact
            ? "flex size-11 items-center justify-center rounded-full text-slate transition-colors hover:bg-champagne-tint hover:text-ink"
            : "inline-flex min-h-11 items-center gap-2 rounded-sm border border-ink px-4 font-body text-button text-ink transition-colors hover:bg-ink hover:text-white"
        }
      >
        {compact ? (
          <MoreVertical aria-hidden="true" className="size-5" strokeWidth={1.5} />
        ) : (
          <>
            Actions
            <ChevronDown aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </>
        )}
      </button>

      {open ? (
        <ul
          id="customer-actions-menu"
          role="menu"
          aria-label="Customer actions"
          className="absolute right-0 z-30 mt-1 min-w-48 rounded-sm border border-stone bg-white py-1 shadow-md"
        >
          <li role="none">
            <Link
              role="menuitem"
              href={`/staff/customers/${customerId}`}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center px-4 font-body text-small text-ink transition-colors hover:bg-champagne-tint"
            >
              View Details
            </Link>
          </li>
          <li role="none">
            <Link
              role="menuitem"
              href={`/staff/customers/${customerId}?edit=customer`}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center px-4 font-body text-small text-ink transition-colors hover:bg-champagne-tint"
            >
              Edit
            </Link>
          </li>
          <li role="none">
            <button
              type="button"
              role="menuitem"
              disabled
              title="Coming soon"
              className="flex min-h-11 w-full items-center px-4 text-left font-body text-small text-mist"
            >
              Delete
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
