import { Check } from "lucide-react";
import { vehicleDetailMock } from "@/features/vehicles/detail-mocks";

// DESIGN.md Screen 3 "Features (checklist grid)" — the export groups the
// equipment into three themed cards.
export function VehicleEquipment() {
  const { equipment } = vehicleDetailMock;

  return (
    <section aria-labelledby="vehicle-equipment-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="font-body text-eyebrow uppercase text-champagne-dark">{equipment.eyebrow}</p>
        <h2 id="vehicle-equipment-title" className="font-heading text-h3 lg:text-h3-lg">
          {equipment.title}
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {equipment.groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-4 rounded-md bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-stone pb-2 text-ink">
              <group.icon aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
              <h3 className="font-body text-button">{group.title}</h3>
            </div>
            <ul className="flex flex-col gap-2">
              {group.items.map((item) => (
                <li key={item} className="flex items-start gap-2 font-body text-small text-slate">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-champagne" strokeWidth={1.5} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
