import Link from "next/link";
import { Banknote, BookmarkPlus, CalendarDays, Cog, Fuel, Gauge, MessageCircle, Phone, Calendar, BadgeCheck, FileText, ShieldCheck } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { siteConfig } from "@/config/site";
import { buttonVariants } from "@/components/ui/button";
import type { VehicleDetailData } from "@/lib/vehicles";
import { VehicleFinanceOptions } from "@/features/vehicles/components/vehicle-finance-options";
import { VehicleQuickActions } from "@/features/vehicles/components/vehicle-quick-actions";
import type { SavedVehicleSummary } from "@/hooks/use-saved-vehicles";

// DESIGN.md Screen 3 right column: status, price and the primary actions.
// Data comes from the DB row; the finance estimate and trust points are
// generic design copy (no invented vehicle facts).

type VehiclePurchaseCardProps = {
  vehicleId: string;
  vehicle: VehicleDetailData;
  summary: SavedVehicleSummary;
};

const statusTone = (status: string) =>
  status === "in_stock"
    ? { bg: "bg-success/10", text: "text-success", dot: "bg-success" }
    : status === "reserved"
      ? { bg: "bg-warning/10", text: "text-warning", dot: "bg-warning" }
      : status === "incoming"
        ? { bg: "bg-info/10", text: "text-info", dot: "bg-info" }
        : { bg: "bg-stone", text: "text-slate", dot: "bg-mist" };

export function VehiclePurchaseCard({ vehicleId, vehicle, summary }: VehiclePurchaseCardProps) {
  const tone = statusTone(vehicle.gallery.status);

  const quickSpecs = [
    { icon: Calendar, label: "Year", value: String(vehicle.year) },
    {
      icon: Gauge,
      label: "Mileage",
      value: vehicle.mileageKm > 0 ? `${vehicle.mileageKm.toLocaleString("en-KE")} km` : "Not recorded",
    },
    { icon: Fuel, label: "Fuel", value: vehicle.fuelType },
    { icon: Cog, label: "Gearbox", value: vehicle.transmission },
  ];

  const trustPoints = [
    { icon: BadgeCheck, text: "Inspection report available from the team" },
    { icon: FileText, text: "Full documentation support" },
    { icon: ShieldCheck, text: "Transparent pricing and history" },
  ];

  return (
    <div className="flex flex-col gap-6 rounded-md border border-stone bg-white p-6 shadow-md lg:sticky lg:top-24">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-caption ${tone.bg} ${tone.text}`}>
            <span aria-hidden="true" className={`size-2 rounded-full ${tone.dot}`} />
            {vehicle.gallery.statusLine}
          </span>
          <span className="font-body text-caption text-mist">REF: {vehicle.reference}</span>
        </div>
        <h1 id="vehicle-title" className="font-heading text-h2 leading-snug">
          {vehicle.title}
        </h1>
      </div>

      <div className="flex flex-col rounded-sm bg-white p-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-heading text-h2 font-semibold tabular-nums lg:text-h2-lg">
            {vehicle.price > 0 ? formatCurrency(vehicle.price) : "Ask for price"}
          </p>
          <span className="font-body text-caption text-mist">{vehicle.priceNote}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone pt-2">
          <p className="flex items-center gap-1.5 font-body text-caption text-graphite">
            <Banknote aria-hidden="true" className="size-4 text-champagne" strokeWidth={1.5} />
            Finance estimate <span className="font-medium text-ink">on request</span>
          </p>
          <VehicleFinanceOptions
            label="Finance"
            title="Financing options"
            lines={[
              "Bank or Sacco financing subject to approval",
              "Flexible deposit arrangements",
              "The team follows up within one business day",
            ]}
            footnote="Estimates are indicative and subject to financier approval."
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-sm bg-ivory p-3">
        {quickSpecs.map((spec) => (
          <div key={spec.label} className="flex items-center gap-2.5 rounded-sm bg-white p-2">
            <spec.icon aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
            <div className="flex flex-col">
              <span className="font-body text-caption uppercase text-mist">{spec.label}</span>
              <span className="font-body text-small font-medium text-ink">{spec.value}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2.5">
        <Link
          href={`/vehicles/${vehicleId}/reserve`}
          className={buttonVariants({ variant: "primary" }) + " w-full gap-2"}
        >
          <BookmarkPlus aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          Reserve this vehicle
        </Link>
        <Link
          href={`/book-viewing?vehicleId=${encodeURIComponent(vehicleId)}`}
          className={buttonVariants({ variant: "secondary" }) + " w-full gap-2"}
        >
          <CalendarDays aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Book a viewing
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={siteConfig.links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "secondary" }) + " h-11 gap-1.5 px-2 text-small"}
        >
          <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
          WhatsApp Chat
        </a>
        <a
          href={siteConfig.links.phone}
          className={buttonVariants({ variant: "iconLight" }) + " h-11 gap-1.5 rounded-sm px-2 text-small"}
        >
          <Phone aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {siteConfig.phone}
        </a>
      </div>

      <VehicleQuickActions vehicle={summary} />

      <ul className="flex flex-col gap-2 rounded-sm bg-ivory p-3.5">
        {trustPoints.map((point) => (
          <li key={point.text} className="flex items-center gap-2 font-body text-caption text-slate">
            <point.icon aria-hidden="true" className="size-4 shrink-0 text-champagne-dark" strokeWidth={1.5} />
            {point.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
