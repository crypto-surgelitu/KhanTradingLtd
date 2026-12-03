"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Gauge, MessageCircle } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { siteConfig } from "@/config/site";
import {
  CompareAddSlot,
  CompareRemoveButton,
} from "@/features/compare/components/compare-controls";
import type { CompareVehicleData } from "@/features/compare/components/compare-actions";
import { MAX_COMPARE_VEHICLES } from "@/hooks/use-compare-vehicles";

// DESIGN.md Section 6, Screen 8 comparison matrix over real vehicles (Phase
// C2). Markup follows the screen export: sticky first column, per-vehicle
// header cards, spec rows and a footer actions row. Spec rows mirror the
// Vehicle Detail spec table's honestly-available fields — the export's
// SAMPLE values (ground clearance, tank capacity, audio…) have no columns and
// are not invented (docs/TASKS.md).

type CompareTableProps = {
  vehicles: CompareVehicleData[];
  savedCount: number;
  onRemove: (vehicleId: string) => void;
};

type SpecRow = {
  label: string;
  values: string[];
  emphasized?: boolean;
};

function buildSpecRows(vehicles: CompareVehicleData[]): SpecRow[] {
  return [
    {
      label: "Year of Manufacture",
      values: vehicles.map((vehicle) => String(vehicle.year)),
      emphasized: true,
    },
    {
      label: "Trim",
      values: vehicles.map((vehicle) => vehicle.trim || "Not recorded"),
    },
    {
      label: "Body Classification",
      values: vehicles.map((vehicle) => vehicle.bodyType),
    },
    {
      label: "Odometer Mileage",
      values: vehicles.map((vehicle) =>
        vehicle.mileageKm > 0
          ? `${vehicle.mileageKm.toLocaleString("en-KE")} km`
          : "Not recorded",
      ),
    },
    {
      label: "Fuel Type",
      values: vehicles.map((vehicle) => vehicle.fuelType),
    },
    {
      label: "Transmission",
      values: vehicles.map((vehicle) => vehicle.transmission),
    },
  ];
}

export function CompareTable({ vehicles, savedCount, onRemove }: CompareTableProps) {
  const specRows = buildSpecRows(vehicles);
  const columnCount = vehicles.length + 1;

  return (
    <div className="overflow-x-auto pb-6">
      <div className="flex min-w-max items-start gap-5">
        <table className="w-full flex-1 border-collapse rounded-md border border-stone bg-white text-left font-body text-small">
          <caption className="sr-only">
            Side-by-side comparison of{" "}
            {vehicles.map((vehicle) => vehicle.title).join(" and ")}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-1/4 rounded-md bg-ivory p-6 align-bottom">
                <span className="font-body text-eyebrow font-semibold tracking-widest text-mist uppercase">
                  Architectural Specification
                </span>
                <h3 className="mt-1 font-heading text-h3 text-ink">
                  Technical Dimensions & Features
                </h3>
                <p className="mt-2 font-body text-small text-slate">
                  Verified factory configurations, local registration
                  compliance, and equipment details.
                </p>
                <p className="mt-6 flex items-center gap-2 border-t border-stone pt-4 font-body text-caption text-mist">
                  <BadgeCheck aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
                  <span>All parameters documented by Khans Trading</span>
                </p>
              </th>
              {vehicles.map((vehicle) => (
                <th key={vehicle.slug} scope="col" className="w-1/4 p-4 align-top font-normal">
                  <div className="flex flex-col">
                    <div className="relative aspect-card overflow-hidden rounded-md bg-ivory">
                      {vehicle.image ? (
                        <Image
                          src={vehicle.image}
                          alt={vehicle.imageAlt}
                          fill
                          sizes="(min-width: 1024px) 320px, (min-width: 768px) 45vw, 80vw"
                          className="object-cover"
                        />
                      ) : null}
                      <StatusBadge status={vehicle.status} className="absolute top-3 left-3 z-10 shadow-sm" />
                      <CompareRemoveButton
                        vehicleTitle={vehicle.title}
                        onRemove={() => onRemove(vehicle.slug)}
                      />
                    </div>
                    <div className="mt-4 flex flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-body text-caption font-semibold tracking-wider text-mist uppercase">
                          {vehicle.reference}
                        </span>
                      </div>
                      <h3 className="mt-1 font-heading text-h3 text-ink">{vehicle.title}</h3>
                      <p className="mt-2 font-heading text-price font-semibold text-ink">
                        {vehicle.price > 0 ? formatCurrency(vehicle.price) : "Ask for price"}
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <Link
                          href={`/vehicles/${vehicle.slug}/reserve`}
                          className={buttonVariants({ variant: "primary", className: "w-full" })}
                        >
                          Reserve
                        </Link>
                        <a
                          href={siteConfig.links.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({ variant: "secondary", className: "w-full gap-1" })}
                        >
                          <MessageCircle aria-hidden="true" className="size-5 text-champagne-dark" strokeWidth={1.5} />
                          <span>Enquire</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={columnCount} className="sticky left-0 z-10 border-y border-stone/60 bg-ivory px-3 py-1">
                <span className="inline-flex items-center gap-2 rounded-sm bg-stone/60 px-3 py-2 font-body text-eyebrow font-semibold tracking-wider text-ink uppercase">
                  Key Specification
                  <Gauge aria-hidden="true" className="size-4 text-slate" strokeWidth={1.5} />
                </span>
              </th>
            </tr>
            {specRows.map((row) => {
              const differs = new Set(row.values).size > 1;
              return (
                <tr key={row.label} data-diff={differs ? "true" : "false"}>
                  <th scope="row" className="sticky left-0 z-10 border-b border-stone/50 bg-white px-3 py-3.5 font-body text-small font-medium text-slate">
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={`${row.label}-${vehicles[index]?.slug ?? index}`}
                      className={cn(
                        "border-b border-stone/50 px-4 py-3.5 text-ink",
                        row.emphasized && "font-semibold",
                      )}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-ivory/50 px-3 py-4">
                <span className="sr-only">Vehicle actions</span>
              </th>
              {vehicles.map((vehicle) => (
                <td key={vehicle.slug} className="border-t border-stone bg-ivory/50 px-4 py-4">
                  <Link
                    href={`/vehicles/${vehicle.slug}`}
                    className={buttonVariants({ variant: "secondary", className: "w-full" })}
                  >
                    View Full Details
                  </Link>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
        {vehicles.length < MAX_COMPARE_VEHICLES ? <CompareAddSlot savedCount={savedCount} /> : null}
      </div>
    </div>
  );
}
