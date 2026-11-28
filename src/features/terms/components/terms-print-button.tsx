"use client";

import { FileText } from "lucide-react";

// DESIGN.md Section 6, Screen 12B — the export's "Download Terms PDF" utility
// button (the Stitch screen wires it to window.print(), i.e. "Save as PDF").
// This is the screen's only interactive leaf; the page itself stays a Server
// Component.
export function TermsPrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-stone bg-white font-body text-button text-ink transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
    >
      <FileText aria-hidden="true" className="size-5" strokeWidth={1.5} />
      <span>Download Terms PDF</span>
    </button>
  );
}
