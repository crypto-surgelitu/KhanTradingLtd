import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ReserveForm } from "@/features/reservation/components/reserve-form";
import { ReserveSummary } from "@/features/reservation/components/reserve-summary";
import { getVehicleBySlug } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Reserve Vehicle",
  description:
    "Submit a reservation request for a vehicle listed by KHANS TRADING Ltd.",
};

export default async function ReserveVehiclePage({
  params,
}: {
  params: { id: string };
}) {
  const vehicle = await getVehicleBySlug(params.id);

  if (!vehicle) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-24">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 pb-6 font-body text-small text-slate">
        <Link href="/" className="transition-colors hover:text-ink">
          Home
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <Link href="/vehicles" className="transition-colors hover:text-ink">
          Vehicles
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">{vehicle.title}</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Reserve Vehicle</span>
      </nav>

      <div className="flex flex-col gap-2 pb-8">
        <h1 className="font-heading text-h1 lg:text-h1-lg">Reserve Vehicle</h1>
        <p className="font-body text-body-l text-slate lg:text-body-l-lg">
          {vehicle.title}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ReserveForm vehicleSlug={vehicle.slug} />
        </div>

        <div className="lg:col-span-4">
          <ReserveSummary vehicle={vehicle} />
        </div>
      </div>
    </div>
  );
}
