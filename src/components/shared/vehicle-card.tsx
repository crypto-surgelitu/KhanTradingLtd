import Image from "next/image";
import Link from "next/link";
import { Car, Fuel, Gauge, MessageCircle, Settings2, Wrench } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { CompareButton } from "@/components/shared/compare-button";
import { FavouriteToggleButton } from "@/components/shared/favourite-toggle-button";
import type { SavedVehicleSummary } from "@/hooks/use-saved-vehicles";
import { StatusBadge, type VehicleStatus } from "@/components/shared/status-badge";

// Data shape for the card. The backend contract (features/vehicles/types.ts)
// replaces this once the schema lands; kept minimal on purpose.
export type VehicleCardData = {
  slug: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  price: number;
  status: VehicleStatus;
  image: string;
  imageAlt: string;
  mileageKm: number;
  transmission: string;
  fuelType: string;
  engineCc: number;
  photoCount: number;
  // The Vehicles screen export draws the drive train as the 4th spec chip
  // (with engine size folded into the fuel label). Home cards keep the
  // DESIGN.md Section 4 row (engine size) when drive is absent.
  drive?: string;
};

type VehicleCardProps = {
  vehicle: VehicleCardData;
  priority?: boolean;
};

const specItems = (vehicle: VehicleCardData) => [
  { icon: Gauge, value: vehicle.mileageKm > 0 ? `${vehicle.mileageKm.toLocaleString("en-KE")} km` : "Not recorded", label: "Mileage" },
  { icon: Settings2, value: vehicle.transmission, label: "Transmission" },
  { icon: Fuel, value: vehicle.fuelType, label: "Fuel type" },
  vehicle.drive
    ? { icon: Car, value: vehicle.drive, label: "Drive" }
    : { icon: Wrench, value: vehicle.engineCc > 0 ? `${vehicle.engineCc.toLocaleString("en-KE")} cc` : "Not recorded", label: "Engine size" },
];

// DESIGN.md Section 4 vehicle card: 4:3 media, status badge top-left, save
// button top-right, photo counter bottom-right, spec row, card footer actions.
export function VehicleCard({ vehicle, priority = false }: VehicleCardProps) {
  // The heart snapshots the card data into the localStorage saved list
  // (Phase D2 pivot) — no server state, so no saved flag comes in.
  const savedSummary: SavedVehicleSummary = {
    id: vehicle.slug,
    title: `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ""}`,
    ...vehicle,
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-stone bg-white transition-all duration-300 ease-design hover:border-ink/12 hover:shadow-md motion-safe:hover:-translate-y-1 motion-reduce:transition-none">
      <div className="relative aspect-card overflow-hidden bg-stone/40">
        {vehicle.image ? (
          <Image
            src={vehicle.image}
            alt={vehicle.imageAlt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 296px, (min-width: 768px) 45vw, calc(100vw - 32px)"
            className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-design motion-safe:group-hover:scale-105"
          />
        ) : null}
        <StatusBadge
          status={vehicle.status}
          className="absolute top-3 left-3 z-10 shadow-sm"
        />
        <div className="absolute top-3 right-3 z-10 flex items-center gap-2 motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-design lg:opacity-80 lg:motion-safe:translate-y-1 lg:group-hover:opacity-100 lg:motion-safe:group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0">
          <CompareButton
            vehicleId={vehicle.slug}
            vehicleLabel={`${vehicle.make} ${vehicle.model}`}
          />
          <FavouriteToggleButton vehicle={savedSummary} />
        </div>
        <span className="absolute right-3 bottom-3 z-10 rounded-full bg-ink/80 px-2 py-1 font-body text-caption text-white">
          1/{vehicle.photoCount}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 lg:p-5">
        <div>
          <h3 className="truncate font-heading text-h3 lg:text-h3-lg">
            {vehicle.make} {vehicle.model}
          </h3>
          <p className="font-body text-small text-slate">
            {vehicle.trim} · {vehicle.year}
          </p>
        </div>
        <p className="font-heading text-price tabular-nums">
          {vehicle.price > 0 ? formatCurrency(vehicle.price) : "Ask for price"}
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-stone pt-3">
          {specItems(vehicle).map((spec) => (
            <p
              key={spec.label}
              className="flex items-center gap-2 font-body text-small text-slate"
            >
              <spec.icon
                aria-hidden="true"
                className="size-5 shrink-0 text-mist"
                strokeWidth={1.5}
              />
              {spec.value}
            </p>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-2 pt-2">
          <Link
            href={`/vehicles/${vehicle.slug}`}
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "flex-1 motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-design motion-safe:group-hover:-translate-y-1 group-hover:bg-ink group-hover:text-white",
            )}
          >
            View details
          </Link>
          <a
            href="https://wa.me/[WHATSAPP]"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Enquire about ${vehicle.make} ${vehicle.model} on WhatsApp`}
            className={cn(
              buttonVariants({ variant: "primary", size: "icon" }),
              "rounded-sm",
            )}
          >
            <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </article>
  );
}
