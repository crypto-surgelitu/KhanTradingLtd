import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { VehicleCard } from "@/components/shared/vehicle-card";
import { getVehicles, parseVehicleListSearch } from "@/lib/vehicles";

// DESIGN.md Screen 3 "Similar vehicles" row — the shared Section 4 vehicle
// card, reused rather than redrawn. Data is the real DB catalogue (newest,
// excluding the vehicle being viewed).
export async function SimilarVehicles({ currentSlug }: { currentSlug: string }) {
  const filters = parseVehicleListSearch({});
  const result = await getVehicles(filters, { limit: 8, excludeSlug: currentSlug });
  const items = result.items.slice(0, 4);

  return (
    <section
      aria-labelledby="similar-vehicles-title"
      className="border-t border-stone bg-ivory py-14 sm:py-18 lg:py-24"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="font-body text-eyebrow uppercase text-champagne-dark">Keep exploring</p>
            <h2 id="similar-vehicles-title" className="font-heading text-h2 lg:text-h2-lg">
              Similar vehicles
            </h2>
            <p className="font-body text-body text-slate">
              More inspected vehicles from the KHANS TRADING Ltd showroom.
            </p>
          </div>
          <Link
            href="/vehicles"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 font-body text-button text-ink transition-colors hover:text-champagne-dark"
          >
            View all vehicles
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((vehicle) => (
            <VehicleCard key={vehicle.slug} vehicle={vehicle} />
          ))}
        </div>
      </div>
    </section>
  );
}
