import Image from "next/image";
import { MapPin, MapPinned } from "lucide-react";
import { cn } from "@/lib/utils";
import { settingsFacilities } from "@/features/admin/components/settings-hub-mocks";

// DESIGN.md Section 8, Admin Screen F facility profiles and location preview
// (docs/design/admin-settings-main.json). The map tile is the export's real
// image (public/images/admin-settings-main/westlands-map.webp); contact values
// come from src/config/site.ts placeholders. Register / Edit actions are
// presentational until the settings actions land (docs/TASKS.md).

const statusToneClasses = {
  success: "border-success/20 bg-success/10 text-success",
  info: "border-info/20 bg-info/10 text-info",
} as const;

export function SettingsFacilitySection() {
  return (
    <section
      aria-label="Facility profiles"
      className="mb-12 rounded-md border border-stone bg-white p-6 shadow-sm md:p-8"
    >
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-stone pb-4 md:flex-row md:items-center">
        <div>
          <p className="mb-1 font-body text-eyebrow uppercase text-champagne-dark">Facility Profiles</p>
          <h2 className="font-heading text-h3 lg:text-h3-lg text-ink">
            Active Dealership Showrooms &amp; Bond Warehouses
          </h2>
        </div>
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 self-start rounded-sm border border-stone bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:self-auto"
        >
          <MapPinned aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Register New Facility
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {settingsFacilities.map((facility) => (
          <article
            key={facility.name}
            className="flex flex-col justify-between rounded-lg border border-stone bg-ivory p-6"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="font-heading text-body-l-lg font-medium text-ink">{facility.name}</h3>
                <span
                  className={cn(
                    "rounded-sm border px-2 py-0.5 font-body text-eyebrow uppercase",
                    statusToneClasses[facility.statusTone],
                  )}
                >
                  {facility.statusLabel}
                </span>
              </div>
              <p className="mb-3 font-body text-small text-slate">{facility.address}</p>
              <div className="mb-4 space-y-1 font-body text-caption text-slate">
                {facility.rows.map((row) => (
                  <div key={row.label}>
                    <span className="text-mist">{row.label}</span> {row.value}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-stone/80 pt-3 font-body text-caption">
              <span className="text-mist">{facility.footer}</span>
              <button
                type="button"
                className="min-h-11 font-medium text-ink transition-colors hover:text-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Edit Desk →
              </button>
            </div>
          </article>
        ))}

        <div className="relative min-h-40 overflow-hidden rounded-lg border border-stone">
          <Image
            src="/images/admin-settings-main/westlands-map.webp"
            alt="Satellite and architectural street map layout of Westlands Nairobi automotive showroom district in high definition editorial monochrome styling with slight champagne accents"
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 flex flex-col justify-between bg-ink/30 p-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-sm bg-white/90 px-2.5 py-1 font-body text-caption font-semibold text-ink">
              <MapPin aria-hidden="true" className="size-3.5 text-danger" strokeWidth={1.5} />
              Westlands HQ Pin
            </span>
            <div className="flex items-center justify-between gap-2 rounded-sm bg-white/95 p-2 font-body text-caption text-ink shadow-sm">
              <span>Geo-fence for staff clock-in</span>
              <span className="font-medium text-success">Radius: 250m Active</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
