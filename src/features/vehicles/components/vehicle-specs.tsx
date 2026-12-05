import { cn } from "@/lib/utils";
import type { VehicleDetailData } from "@/lib/vehicles";

// DESIGN.md Screen 3 "Specifications table (two columns)" — the export draws
// the rows as two alternating-fill columns inside one white card. Rows come
// from the DB row; missing columns show "Not recorded".
export function VehicleSpecs({ vehicle }: { vehicle: VehicleDetailData }) {
  const rows: { label: string; value: string }[] = [
    { label: "Year", value: String(vehicle.year) },
    { label: "Make", value: vehicle.make },
    { label: "Model", value: vehicle.model },
    { label: "Trim", value: vehicle.trim || "Not recorded" },
    { label: "Body type", value: vehicle.bodyTypeDisplay },
    {
      label: "Mileage",
      value:
        vehicle.mileageKm > 0
          ? `${vehicle.mileageKm.toLocaleString("en-KE")} km`
          : "Not recorded",
    },
    { label: "Fuel type", value: vehicle.fuelType },
    { label: "Transmission", value: vehicle.transmission },
    { label: "Engine size", value: "Not recorded" },
    { label: "Colour", value: "Not recorded" },
    { label: "Drive", value: "Not recorded" },
  ];

  const half = Math.ceil(rows.length / 2);
  const columns = [rows.slice(0, half), rows.slice(half)];

  return (
    <section aria-labelledby="vehicle-specs-title" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="vehicle-specs-title" className="font-heading text-h3 lg:text-h3-lg">
          Specifications
        </h2>
        <p className="font-body text-caption uppercase text-mist">Verified details</p>
      </div>
      <div className="overflow-hidden rounded-md bg-white shadow-sm">
        <div className="grid grid-cols-1 divide-y divide-stone md:grid-cols-2 md:divide-y-0">
          {columns.map((column, columnIndex) => (
            <table key={columnIndex} aria-label={`Vehicle specifications, column ${columnIndex + 1}`} className="w-full border-collapse">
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
                        row.value === "Not recorded" ? "text-slate" : "text-ink",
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
