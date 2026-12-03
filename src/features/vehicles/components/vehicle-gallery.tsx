"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, Heart, Maximize2, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { StatusBadge, type VehicleStatus } from "@/components/shared/status-badge";
import { useToast } from "@/components/shared/toast-provider";
import { useSavedVehicles } from "@/hooks/use-saved-vehicles";
import type { SavedVehicleSummary } from "@/hooks/use-saved-vehicles";
import { cn } from "@/lib/utils";
import type { VehicleDetailImage } from "@/lib/vehicles";

// DESIGN.md Screen 3 gallery: one large media area with an overlay badge
// stack, save and fullscreen controls, a photo counter, and a thumbnail strip.
// The strip swaps the large image (the export's inline script behaviour); the
// counter keeps the export's "N / 5 Curated Angles" label. The heart toggles
// the frontend-only saved store (Phase D2 pivot) over the summary the detail
// page passes in.

type VehicleGalleryProps = {
  summary: SavedVehicleSummary;
  cover: VehicleDetailImage;
  angles: VehicleDetailImage[];
  status: VehicleStatus;
  statusLine: string;
  inspectedLabel: string;
};

export function VehicleGallery({
  summary,
  cover,
  angles,
  status,
  statusLine,
  inspectedLabel,
}: VehicleGalleryProps) {
  const images = [cover, ...angles];
  const [active, setActive] = useState(0);
  const { isSaved, toggleSavedVehicle } = useSavedVehicles();
  const { showToast } = useToast();
  const saved = isSaved(summary.id);
  const current = images[active] ?? cover;
  // Thumb 1 stands for "angle 1" (the cover) until another angle is picked.
  const highlightedThumb = active === 0 ? 0 : active - 1;

  const handleSaveToggle = () => {
    // One saved-vehicle source of truth for the gallery and the sidebar card.
    showToast(
      saved ? "Removed from Saved Vehicles" : "Added to Saved Vehicles",
      saved ? "removed" : "saved",
    );
    toggleSavedVehicle(summary);
  };

  return (
    <section aria-label="Vehicle photos" className="flex flex-col gap-2">
      <div className="group relative aspect-video overflow-hidden rounded-md bg-graphite">
        <Image
          key={current.src}
          src={current.src}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 820px, calc(100vw - 32px)"
          className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-design motion-safe:group-hover:scale-103"
        />
        <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2">
          <StatusBadge status={status} className="shadow-sm" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1 font-body text-caption uppercase text-white shadow-sm">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-champagne" strokeWidth={1.5} />
            {inspectedLabel}
          </span>
        </div>
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          <Button
            variant="iconDark"
            size="icon"
            aria-label={saved ? "Remove vehicle from saved vehicles" : "Save vehicle"}
            aria-pressed={saved}
            onClick={handleSaveToggle}
            className="bg-ink/60 hover:bg-ink"
          >
            <Heart
              aria-hidden="true"
              className={cn("size-5", saved && "fill-current text-champagne")}
              strokeWidth={1.5}
            />
          </Button>
          <a
            href={current.src}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open full size photo"
            className={cn(
              buttonVariants({ variant: "iconDark", size: "icon" }),
              "bg-ink/60 hover:bg-ink",
            )}
          >
            <Maximize2 aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </a>
        </div>
        <p className="absolute right-4 bottom-4 z-10 flex items-center gap-1.5 rounded-full bg-ink/75 px-3 py-1.5 font-body text-caption text-white">
          <Camera aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
          {current.label}
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {angles.map((angle, index) => (
          <button
            key={angle.src}
            type="button"
            aria-label={`Show photo ${index + 1}: ${angle.label}`}
            aria-pressed={highlightedThumb === index}
            onClick={() => setActive(index + 1)}
            className={cn(
              "relative aspect-card min-h-11 overflow-hidden rounded-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              highlightedThumb === index
                ? "opacity-100 ring-2 ring-champagne ring-offset-2 ring-offset-ivory"
                : "opacity-80 ring-1 ring-transparent ring-offset-2 ring-offset-ivory hover:opacity-100 hover:ring-stone",
            )}
          >
            <Image
              src={angle.src}
              alt=""
              fill
              sizes="(min-width: 1024px) 160px, 18vw"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
