import { Download, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

// Documents and inspection notes card (DESIGN.md Screen 3). The download is
// presentational until document storage lands with the backend; the copy
// reflects the honest "not recorded" state for this vehicle.
export function VehicleDossier() {
  return (
    <section aria-labelledby="vehicle-dossier-title" className="flex flex-col items-start gap-6 rounded-md border border-stone bg-ivory p-6 md:flex-row md:items-center md:justify-between md:p-8">
      <div className="flex items-start gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-ink text-champagne">
          <FolderOpen aria-hidden="true" className="size-7" strokeWidth={1.5} />
        </span>
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="vehicle-dossier-title" className="font-heading text-h3 lg:text-h3-lg">
              Documents &amp; inspection notes
            </h2>
            <span className="rounded-sm bg-stone px-2 py-0.5 font-body text-caption uppercase text-graphite">
              Not recorded
            </span>
          </div>
          <p className="mt-1 max-w-xl font-body text-small text-slate">
            Inspection notes and documents have not been recorded for this
            vehicle yet. The team can provide them on request.
          </p>
        </div>
      </div>
      <Button type="button" className="gap-2 shrink-0">
        <Download aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Download dossier
      </Button>
    </section>
  );
}
