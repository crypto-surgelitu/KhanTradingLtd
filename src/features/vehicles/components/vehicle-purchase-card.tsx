import Link from "next/link";
import { Banknote, BookmarkPlus, CalendarDays, MessageCircle, Phone } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { siteConfig } from "@/config/site";
import { buttonVariants } from "@/components/ui/button";
import { vehicleDetailMock } from "@/features/vehicles/detail-mocks";
import { VehicleFinanceOptions } from "@/features/vehicles/components/vehicle-finance-options";
import { VehicleQuickActions } from "@/features/vehicles/components/vehicle-quick-actions";

// DESIGN.md Screen 3 right column: status, price and the primary actions. The
// export pins it under the header on desktop; on mobile it stacks below the
// gallery (page grid order). Contact targets come from src/config/site.ts.

type VehiclePurchaseCardProps = { vehicleId: string };

export function VehiclePurchaseCard({ vehicleId }: VehiclePurchaseCardProps) {
  const vehicle = vehicleDetailMock;

  return (
    <div className="flex flex-col gap-6 rounded-md border border-stone bg-white p-6 shadow-md lg:sticky lg:top-24">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          {/* Mock data is a single in-stock vehicle; tone follows the sample. */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 font-body text-caption text-success">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {vehicle.statusLine}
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
            {formatCurrency(vehicle.price)}
          </p>
          <span className="font-body text-caption text-mist">{vehicle.priceNote}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone pt-2">
          <p className="flex items-center gap-1.5 font-body text-caption text-graphite">
            <Banknote aria-hidden="true" className="size-4 text-champagne" strokeWidth={1.5} />
            Or from <span className="font-medium text-ink">{vehicle.monthlyFrom}</span>
          </p>
          <VehicleFinanceOptions
            label={vehicle.finance.label}
            title={vehicle.finance.title}
            lines={vehicle.finance.lines}
            footnote={vehicle.finance.footnote}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-sm bg-ivory p-3">
        {vehicle.quickSpecs.map((spec) => (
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
          {vehicle.reserveLabel}
        </Link>
        <Link
          href={`/vehicles/${vehicleId}/book`}
          className={buttonVariants({ variant: "secondary" }) + " w-full gap-2"}
        >
          <CalendarDays aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {vehicle.viewingLabel}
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

      <VehicleQuickActions vehicleId={vehicleId} />

      <ul className="flex flex-col gap-2 rounded-sm bg-ivory p-3.5">
        {vehicle.trustPoints.map((point) => (
          <li key={point.text} className="flex items-center gap-2 font-body text-caption text-slate">
            <point.icon aria-hidden="true" className="size-4 shrink-0 text-champagne-dark" strokeWidth={1.5} />
            {point.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
