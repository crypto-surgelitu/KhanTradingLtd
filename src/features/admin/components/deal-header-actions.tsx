"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, MoreVertical, PauseCircle, Printer, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Deal header action cluster for the Admin Deal Detail screen (export:
// overflow dropdown with Put on Hold / Print Dossier / Cancel Deal, Record
// Payment, Move to Next Stage). Client leaf for the dropdown and button state.
// "Move to Next Stage" links ?move=stage, which opens the MoveDealStageForm
// panel on the detail page (Phase B2 — wired to moveDealStage). The overflow
// items and Record Payment stay unwired TODOs —
// TODO(KHANS TRADING Ltd / backend): wire to the payment / hold server
// actions in features/deals/actions.ts (docs/TASKS.md). No action logic is
// invented here.

export function DealHeaderActions({ dealId }: { dealId: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div ref={containerRef} className="relative">
        <button
          type="button"
          aria-label="More options"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className={cn(
            "flex size-11 items-center justify-center rounded-md bg-white text-ink shadow-sm transition-colors hover:bg-stone/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
            menuOpen && "bg-stone/60",
          )}
        >
          <MoreVertical aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
        {menuOpen ? (
          <div
            role="menu"
            aria-label="Deal options"
            className="absolute right-0 z-30 mt-2 w-48 rounded-md bg-white py-1 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-ink transition-colors hover:bg-stone/40"
            >
              <PauseCircle aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
              Put on Hold
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-ink transition-colors hover:bg-stone/40"
            >
              <Printer aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
              Print Dossier
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-danger transition-colors hover:bg-danger/10"
            >
              <XCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Cancel Deal
            </button>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        className="flex h-11 items-center gap-2 rounded-md bg-white px-4 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Banknote aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        Record Payment
      </button>
      <Link
        href={`/admin/deals/${dealId}?move=stage`}
        className="flex h-11 items-center gap-2 rounded-md bg-ink px-6 font-body text-button text-white shadow-md transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Move to Next Stage
        <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
      </Link>
    </div>
  );
}
