import { cn } from "@/lib/utils";
import { vehicleDetailMock } from "@/features/vehicles/detail-mocks";

// DESIGN.md Screen 3 "Specifications table (two columns)" — the export draws
// the rows as two alternating-fill columns inside one white card.
export function VehicleSpecs() {
  const { specs } = vehicleDetailMock;

  return (
    <section aria-labelledby="vehicle-specs-title" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="vehicle-specs-title" className="font-heading text-h3 lg:text-h3-lg">
          {specs.title}
        </h2>
        <p className="font-body text-caption uppercase text-mist">{specs.eyebrow}</p>
      </div>
      <div className="overflow-hidden rounded-md bg-white shadow-sm">
        <div className="grid grid-cols-1 divide-y divide-stone md:grid-cols-2 md:divide-y-0">
          {specs.columns.map((column, columnIndex) => (
            <table key={columnIndex} className="w-full border-collapse">
              <tbody>
                {column.map((row, rowIndex) => (
                  <tr key={row.label} className={rowIndex % 2 === 0 ? "bg-white" : "bg-ivory"}>
                    <th
                      scope="row"
                      className="px-4 py-3.5 text-left font-body text-small font-normal text-mist"
                    >
                      {row.label}
                    </th>
                    <td
                      className={cn(
                        "px-4 py-3.5 text-right font-body text-small font-medium",
                        row.tone === "success"
                          ? "text-success"
                          : row.tone === "muted"
                            ? "text-slate"
                            : "text-ink",
                      )}
                    >
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </div>
    </section>
  );
}
