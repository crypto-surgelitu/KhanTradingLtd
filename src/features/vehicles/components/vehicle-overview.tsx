import { vehicleDetailMock } from "@/features/vehicles/detail-mocks";

// DESIGN.md Screen 3 "Overview": short narrative plus the export's four
// key-highlight cards.
export function VehicleOverview() {
  const { overview, highlights } = vehicleDetailMock;

  return (
    <section aria-labelledby="vehicle-overview-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="font-body text-eyebrow uppercase text-champagne-dark">{overview.eyebrow}</p>
        <h2 id="vehicle-overview-title" className="font-heading text-h2 lg:text-h2-lg">
          {overview.title}
        </h2>
      </div>
      <div className="flex flex-col gap-2 font-body text-body text-slate">
        {overview.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {highlights.map((highlight) => (
          <div key={highlight.title} className="flex items-start gap-4 rounded-md bg-white p-6 shadow-sm">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-champagne-tint">
              <highlight.icon aria-hidden="true" className="size-6 text-champagne-dark" strokeWidth={1.5} />
            </span>
            <div className="flex flex-col">
              <h3 className="font-body text-button text-ink">{highlight.title}</h3>
              <p className="mt-1 font-body text-small text-slate">{highlight.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
