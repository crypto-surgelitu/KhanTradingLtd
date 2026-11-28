"use client";

import { useState } from "react";
import { Check, Heart, Scale, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Sidebar utility bar (save, compare, share). Save and compare are toggles;
// share copies the page link and confirms in text (never colour alone).

export function VehicleQuickActions() {
  const [saved, setSaved] = useState(false);
  const [compared, setCompared] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const itemClass =
    "flex min-h-11 items-center gap-1.5 p-2 font-body text-small text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

  return (
    <div className="flex items-center justify-around border-t border-stone pt-2">
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => setSaved((value) => !value)}
        className={cn(itemClass, saved && "text-ink")}
      >
        <Heart
          aria-hidden="true"
          className={cn("size-5", saved && "fill-current text-champagne")}
          strokeWidth={1.5}
        />
        Save
      </button>
      <span aria-hidden="true" className="text-stone">
        |
      </span>
      <button
        type="button"
        aria-pressed={compared}
        onClick={() => setCompared((value) => !value)}
        className={cn(itemClass, compared && "text-ink")}
      >
        <Scale aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Compare
      </button>
      <span aria-hidden="true" className="text-stone">
        |
      </span>
      <button type="button" onClick={handleShare} className={itemClass}>
        {copied ? (
          <Check aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
        ) : (
          <Share2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
        )}
        {copied ? "Link copied" : "Share"}
      </button>
    </div>
  );
}
