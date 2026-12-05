import Image from "next/image";
import { StatusBadge } from "@/components/shared/status-badge";
import type { VehicleDetailData } from "@/lib/vehicles";
import { formatCurrency } from "@/lib/format";

export function ReserveSummary({ vehicle }: { vehicle: VehicleDetailData }) {
  return (
    <aside aria-label="Reservation summary" className="flex flex-col gap-6 lg:sticky lg:top-28">
      <div className="flex flex-col gap-4 rounded-md border border-stone bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={vehicle.gallery.status} />
        </div>

        {vehicle.gallery.cover.src ? (
          <div className="relative aspect-video overflow-hidden rounded-md">
            <Image
              src={vehicle.gallery.cover.src}
              alt={vehicle.gallery.cover.alt}
              fill
              sizes="(min-width: 1024px) 33vw, calc(100vw - 32px)"
              className="object-cover"
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h3 lg:text-h3-lg">
            {vehicle.title}
          </h2>
          <p className="font-body text-small text-slate">
            {[vehicle.transmission, vehicle.fuelType, vehicle.mileageKm > 0 ? `${vehicle.mileageKm.toLocaleString("en-KE")} km` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <dl className="flex flex-col gap-3 border-t border-stone pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-body text-small text-slate">Vehicle price</dt>
            <dd className="font-heading text-price tabular-nums text-ink">
              {vehicle.price > 0 ? formatCurrency(vehicle.price) : "Ask for price"}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
