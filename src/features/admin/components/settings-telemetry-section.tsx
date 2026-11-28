import { CheckCircle2, Download, History, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { settingsTelemetryMetrics } from "@/features/admin/components/settings-hub-mocks";

// DESIGN.md Section 8, Admin Screen F platform health panel
// (docs/design/admin-settings-main.json): the dark graphite telemetry card.
// Export / audit-trail actions are presentational until the settings actions
// land (docs/TASKS.md); the export and audit views are JS-driven overlays in
// the design and stay out of this static hub.

export function SettingsTelemetrySection() {
  return (
    <section
      aria-label="Platform health"
      className="relative overflow-hidden rounded-md bg-graphite p-6 text-white shadow-md md:p-8"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 flex w-80 items-center justify-center opacity-5"
      >
        <Settings2 className="size-64" strokeWidth={1.5} />
      </span>

      <div className="relative z-10">
        <div className="flex flex-col gap-6 border-b border-white/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-1 flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-success" />
              <span className="font-body text-eyebrow uppercase text-champagne">
                Dealership Platform Health &amp; Telemetry
              </span>
            </p>
            <h2 className="font-heading text-h3 lg:text-h3-lg text-white">
              Core Infrastructure &amp; Statutory Services
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/20 bg-ink px-4 font-body text-button text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
            >
              <Download aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Export Full Configuration
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-champagne px-4 font-body text-button text-ink transition-colors hover:bg-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
            >
              <History aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Activity Audit Trail
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 pt-6 md:grid-cols-2 lg:grid-cols-4">
          {settingsTelemetryMetrics.map((metric) => (
            <div key={metric.label} className="flex flex-col">
              <span className="flex items-center gap-1.5 font-body text-caption text-mist">
                <metric.icon aria-hidden="true" className="size-4 text-champagne" strokeWidth={1.5} />
                {metric.label}
              </span>
              <span className="mt-1 flex flex-wrap items-baseline gap-2">
                <span
                  className={cn(
                    "text-white",
                    metric.valueStyle === "number"
                      ? "font-heading text-h2 tracking-tight"
                      : "font-body text-body-l font-medium",
                  )}
                >
                  {metric.value}
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1 font-body text-caption text-champagne",
                    metric.check ? "mt-1" : undefined,
                  )}
                >
                  {metric.check ? (
                    <CheckCircle2 aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
                  ) : null}
                  {metric.note}
                </span>
              </span>
              {metric.bar ? (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-1/4 rounded-full bg-success" />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
