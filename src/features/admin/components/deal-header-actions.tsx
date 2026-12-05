"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Eye,
  MoreVertical,
  PauseCircle,
  Printer,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { putDealOnHold } from "@/features/deals/actions";

// Deal header action cluster for the Admin Deal Detail screen (export:
// overflow dropdown with Put on Hold / Print Dossier / Cancel Deal, Record
// Payment, Move to Next Stage). Client leaf for the dropdown and button state.
// "Put on Hold" / "Release Hold" calls putDealOnHold(dealId, !onHold) here
// and refreshes the page (the label flips with the refreshed state);
// "Cancel Deal" links ?cancel=deal and "Record Payment" links ?record=payment
// (their panels render on the detail page — Phase B4), and "Move to Next
// Stage" links ?move=stage (Phase B2). Errors surface in a B1-style alert in
// this cluster. "Print Dossier" stays an unwired TODO —
// TODO(KHANS TRADING Ltd / backend): wire to the dossier/print flow
// (docs/TASKS.md). No action logic is invented here.

export function DealHeaderActions({
  dealId,
  onHold,
}: {
  dealId: string;
  onHold: boolean;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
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

  async function handleHoldToggle() {
    if (pending) return;

    setPending(true);
    setActionError("");

    try {
      const result = await putDealOnHold(dealId, !onHold);

      if (!result.ok) {
        setActionError(result.error.message);
      } else {
        // The refreshed page re-renders the label from the new hold state.
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setActionError("The hold state could not be updated. Please try again.");
    } finally {
      setPending(false);
    }
  }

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
            <Link
              role="menuitem"
              href={`/staff/deals/${dealId}`}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-ink transition-colors hover:bg-stone/40"
            >
              <Eye aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
              View Details
            </Link>
            <Link
              role="menuitem"
              href={`/staff/deals/${dealId}?move=stage`}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-ink transition-colors hover:bg-stone/40"
            >
              <ArrowRight aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
              Update Status
            </Link>
            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => {
                setMenuOpen(false);
                void handleHoldToggle();
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-ink transition-colors hover:bg-stone/40"
            >
              <PauseCircle aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
              {onHold ? "Release Hold" : "Put on Hold"}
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
            <Link
              role="menuitem"
              href={`/staff/deals/${dealId}?cancel=deal`}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 font-body text-small text-danger transition-colors hover:bg-danger/10"
            >
              <XCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Cancel Deal
            </Link>
          </div>
        ) : null}
      </div>

      <Link
        href={`/staff/deals/${dealId}?record=payment`}
        className="flex h-11 items-center gap-2 rounded-md bg-white px-4 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Banknote aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        Record Payment
      </Link>
      <Link
        href={`/staff/deals/${dealId}?move=stage`}
        className="flex h-11 items-center gap-2 rounded-md bg-ink px-6 font-body text-button text-white shadow-md transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Move to Next Stage
        <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
      </Link>

      {actionError ? (
        <div role="alert" className="flex w-full items-start gap-2 rounded-sm bg-danger/10 p-3">
          <AlertCircle
            aria-hidden="true"
            className="size-5 shrink-0 text-danger"
            strokeWidth={1.5}
          />
          <p className="font-body text-small text-danger">{actionError}</p>
        </div>
      ) : null}
    </div>
  );
}
