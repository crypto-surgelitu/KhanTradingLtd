import Link from "next/link";
import { TbBus, TbCar, TbCarOffRoad, TbCarSuv, TbDiamond, TbTruck } from "react-icons/tb";
import { SectionHeader } from "@/components/shared/section-header";

// Tabler glyphs (react-icons/tb) — stroke-rendered like Lucide, so the
// strokeWidth={1.5} usage below keeps the site's visual weight. `TbCarSport`
// (the export's sporty hatchback) does not exist in react-icons/tb; the
// closest distinct automotive silhouette, `TbCarOffRoad`, stands in.
const bodyTypes = [
  { label: "SUV", slug: "suv", icon: TbCarSuv },
  { label: "Sedan", slug: "sedan", icon: TbCar },
  { label: "Hatchback", slug: "hatchback", icon: TbCarOffRoad },
  { label: "Pickup", slug: "pickup", icon: TbTruck },
  { label: "Van", slug: "van", icon: TbBus },
  { label: "Luxury", slug: "luxury", icon: TbDiamond },
];

// DESIGN.md Screen 1 section 3: six body-type tiles with line icons.
// Two columns on mobile, three on tablet, six on desktop.
export function BodyTypeTiles() {
  return (
    <section className="bg-ivory pt-14 pb-6 sm:pt-16 sm:pb-8 lg:pt-16 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Categories" title="Browse by body type" />
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
          {bodyTypes.map((type) => (
            <li key={type.slug}>
              <Link
                href={`/vehicles?body_type=${type.slug}`}
                data-reveal
                className="flex h-full flex-col items-center gap-3 rounded-md border border-stone bg-white p-6 transition-all duration-300 ease-design hover:border-ink/12 hover:shadow-md motion-safe:hover:-translate-y-1 motion-reduce:transition-none"
              >
                <type.icon
                  aria-hidden="true"
                  className="size-6 text-ink"
                  strokeWidth={1.5}
                />
                <span className="font-body text-body">{type.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
