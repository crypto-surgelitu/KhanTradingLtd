"use client";

import { useState } from "react";
import Image from "next/image";
import { Crop, Delete, MonitorPlay, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { editVehicle, editVehiclePhotos, type EditVehiclePhoto } from "@/features/admin/mocks";

// Tab 4 — Image Management (default active tab). Client leaf: the dropzone,
// per-photo delete and "Set as Cover" actions are real UI state only.
// TODO(KHANS TRADING Ltd / backend): wire upload, delete and reordering to the
// vehicle media actions in features/vehicles/actions.ts (docs/TASKS.md).

function badgeTone(badge: string | undefined) {
  if (badge === "Cover Photo") return "bg-ink text-champagne";
  return "bg-white/90 text-ink";
}

export function EditVehicleMediaManager() {
  const [photos, setPhotos] = useState<EditVehiclePhoto[]>([...editVehiclePhotos]);
  const [coverId, setCoverId] = useState("p1");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 rounded-md bg-white p-6 shadow-sm lg:p-8">
        <div className="flex flex-col gap-4 border-b border-stone pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">Media Gallery &amp; Digital Assets</h2>
            <p className="mt-1 font-body text-small text-slate">
              Drag photos to reorder showroom priority. The first slot serves as
              the public cover photo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-sm bg-stone/40 px-2.5 py-1 font-body text-caption text-slate">
              <span className="font-semibold text-ink">{photos.length}</span> of{" "}
              {editVehicle.slotsTotal} Slots Occupied
            </span>
            <button
              type="button"
              className="flex h-9 items-center gap-1 rounded-sm bg-stone/40 px-3 font-body text-button text-ink transition-colors hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Enhance All Colors
            </button>
          </div>
        </div>

        <div className="group relative flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-stone bg-white p-8 text-center transition-colors hover:border-champagne hover:bg-champagne-tint/10">
          <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-stone/40 text-slate transition-colors group-hover:bg-champagne-tint group-hover:text-champagne-dark">
            <UploadCloud aria-hidden="true" className="size-7" strokeWidth={1.5} />
          </div>
          <p className="font-heading text-h3 text-ink">
            Drop high-resolution vehicle photos here or{" "}
            <span className="text-champagne-dark underline decoration-champagne decoration-1 underline-offset-4">
              Browse Files
            </span>
          </p>
          <p className="mt-1 max-w-md font-body text-caption text-slate">
            Supports RAW, JPEG, PNG, WEBP up to 25MB per file. 4:3 or 16:9 ratio
            recommended for maximum showroom fidelity.
          </p>
          <input
            type="file"
            multiple
            aria-label="Upload vehicle photos"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </div>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {photos.map((photo) => {
            const isCover = photo.id === coverId;
            return (
              <li key={photo.id} className="group relative flex flex-col overflow-hidden rounded-md bg-stone/40 shadow-sm">
                <div className="relative aspect-card w-full overflow-hidden bg-graphite">
                  <Image
                    src={photo.image}
                    alt={photo.imageAlt}
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-103"
                  />
                  <div className="absolute left-2.5 top-2.5 flex items-center gap-1">
                    {isCover ? (
                      <span className="rounded-sm bg-ink px-2 py-0.5 font-body text-eyebrow uppercase text-champagne shadow-sm">
                        Cover Photo
                      </span>
                    ) : photo.badge ? (
                      <span className={cn("rounded-sm px-2 py-0.5 font-body text-eyebrow uppercase shadow-sm", badgeTone(photo.badge))}>
                        {photo.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                    {isCover ? (
                      <button
                        type="button"
                        aria-label={`Crop and edit framing of ${photo.file}`}
                        title="Crop & Edit Framing"
                        className="flex size-8 items-center justify-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        <Crop aria-hidden="true" className="size-4" strokeWidth={1.5} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCoverId(photo.id)}
                        className="rounded-sm bg-white/90 px-3 py-1.5 font-body text-button text-ink shadow-md transition-colors hover:bg-champagne hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        Set as Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPhotos((current) => current.filter((item) => item.id !== photo.id))}
                      aria-label={`Delete ${photo.file}`}
                      title="Delete Asset"
                      className="flex size-8 items-center justify-center rounded-full bg-white/90 text-danger shadow transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <Delete aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 bg-white p-3 font-body text-caption text-slate">
                  <span className="truncate font-medium text-ink">{photo.file}</span>
                  <span className="shrink-0 text-mist">{photo.size}</span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col items-start gap-6 rounded-md bg-ivory p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-white text-ink shadow-sm">
              <MonitorPlay aria-hidden="true" className="size-6" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="font-heading text-h3 text-ink">360° Virtual Walkthrough &amp; Video Tour</h3>
              <p className="mt-0.5 font-body text-caption text-slate">
                Embed YouTube 4K Walkaround or Matterport 3D interior scan
                directly onto the car&apos;s public page.
              </p>
            </div>
          </div>
          <div className="flex w-full items-center gap-2 md:w-96">
            <label htmlFor="edit-tour-url" className="sr-only">
              Virtual tour URL
            </label>
            <input
              id="edit-tour-url"
              name="tourUrl"
              type="url"
              defaultValue={editVehicle.tourUrl}
              className="h-11 flex-1 rounded-sm border border-stone bg-white px-4 font-body text-small text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            />
            <button
              type="button"
              className="h-11 shrink-0 rounded-sm bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Update URL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
