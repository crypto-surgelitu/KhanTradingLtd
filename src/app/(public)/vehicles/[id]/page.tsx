import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BadgeCheck, ChevronRight, FileText, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { formatCurrency } from "@/lib/format";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo";
import { getVehicleBySlug } from "@/lib/vehicles";
import type { VehicleDetailData } from "@/lib/vehicles";
import type { SavedVehicleSummary } from "@/hooks/use-saved-vehicles";
import { VehicleGallery } from "@/features/vehicles/components/vehicle-gallery";
import { VehicleOverview } from "@/features/vehicles/components/vehicle-overview";
import { VehicleSpecs } from "@/features/vehicles/components/vehicle-specs";
import { VehicleEquipment } from "@/features/vehicles/components/vehicle-equipment";
import { VehicleDossier } from "@/features/vehicles/components/vehicle-dossier";
import { VehicleMobileConversionBar } from "@/features/vehicles/components/vehicle-mobile-conversion-bar";
import { VehiclePurchaseCard } from "@/features/vehicles/components/vehicle-purchase-card";
import { SimilarVehicles } from "@/features/vehicles/components/similar-vehicles";

// AGENTS.md Section 7: validate the route boundary with Zod before the id is
// used — it is interpolated into /vehicles/[id]/reserve and /book links, so
// only plain slug segments may pass (dots, slashes or encoding must 404
// before they can alter a link target). Mirrors SLUG_PATTERN in
// src/hooks/use-saved-vehicles.ts (second use; share at the third).
const vehicleIdSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);
const getCachedVehicleBySlug = cache(getVehicleBySlug);

const verificationIcons = [BadgeCheck, FileText, ShieldCheck] as const;

export async function generateMetadata({
  params,
}: Readonly<{ params: { id: string } }>): Promise<Metadata> {
  const parsedId = vehicleIdSchema.safeParse(params.id);
  if (!parsedId.success) notFound();

  const vehicle = await getCachedVehicleBySlug(parsedId.data);
  if (!vehicle) notFound();

  const price = vehicle.price > 0 ? formatCurrency(vehicle.price) : "Price on request";
  const mileage =
    vehicle.mileageKm > 0
      ? `${vehicle.mileageKm.toLocaleString("en-KE")} km`
      : "mileage not listed";

  return createPageMetadata(
    `${vehicle.year} ${vehicle.make} ${vehicle.model} for Sale in Mombasa`,
    `${vehicle.title} for sale in Mombasa, Kenya. ${price}; ${mileage}. View specifications and contact KHANS TRADING Ltd.`,
    `/vehicles/${vehicle.slug}`,
  );
}

// Saved-vehicle summary for the Phase D2 localStorage store (the card data
// the shared VehicleCard renders). Engine size is not carried by the detail
// DTO, so it renders "Not recorded" on the card, exactly as the detail spec
// table shows it.
function toSavedSummary(vehicle: VehicleDetailData): SavedVehicleSummary {
  return {
    id: vehicle.slug,
    slug: vehicle.slug,
    title: vehicle.title,
    make: vehicle.make,
    model: vehicle.model,
    trim: vehicle.trim,
    year: vehicle.year,
    price: vehicle.price,
    status: vehicle.gallery.status,
    image: vehicle.gallery.cover.src,
    imageAlt: vehicle.gallery.cover.alt,
    mileageKm: vehicle.mileageKm,
    transmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    engineCc: 0,
    photoCount: 1 + vehicle.gallery.angles.length,
  };
}

function buildVehicleJsonLd(vehicle: VehicleDetailData): Record<string, unknown> {
  const availability =
    vehicle.gallery.status === "in_stock"
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: vehicle.title,
    brand: { "@type": "Brand", name: vehicle.make },
    model: vehicle.trim ? `${vehicle.model} ${vehicle.trim}` : vehicle.model,
    vehicleModelDate: String(vehicle.year),
    vehicleTransmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    ...(vehicle.mileageKm > 0
      ? {
          mileageFromOdometer: {
            "@type": "QuantitativeValue",
            value: vehicle.mileageKm,
            unitCode: "KMT",
          },
        }
      : {}),
    ...(vehicle.gallery.cover.src
      ? { image: absoluteSiteUrl(vehicle.gallery.cover.src) }
      : {}),
    url: absoluteSiteUrl(`/vehicles/${vehicle.slug}`),
    ...(vehicle.price > 0
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "KES",
            price: vehicle.price,
            availability,
            seller: { "@type": "Organization", name: siteConfig.name },
          },
        }
      : {}),
  };
}

function buildBreadcrumbJsonLd(vehicle: VehicleDetailData): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteSiteUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Vehicles",
        item: absoluteSiteUrl("/vehicles"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: vehicle.title,
        item: absoluteSiteUrl(`/vehicles/${vehicle.slug}`),
      },
    ],
  };
}

export default async function VehicleDetailPage({
  params,
}: Readonly<{ params: { id: string } }>) {
  // AGENTS.md Section 7: validate the route boundary before the id is used.
  const parsedId = vehicleIdSchema.safeParse(params.id);
  if (!parsedId.success) notFound();

  const vehicle = await getCachedVehicleBySlug(parsedId.data);
  if (!vehicle) notFound();

  const savedSummary = toSavedSummary(vehicle);

  return (
    <>
      <JsonLd data={buildVehicleJsonLd(vehicle)} />
      <JsonLd data={buildBreadcrumbJsonLd(vehicle)} />
      <article aria-labelledby="vehicle-title">
        <div className="w-full bg-champagne-tint/40">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 font-body text-caption uppercase text-graphite">
              <span aria-hidden="true" className="size-2 rounded-full bg-success" />
              {vehicle.verificationBar.label}
            </p>
            <ul className="flex flex-wrap items-center gap-4">
              {vehicle.verificationBar.items.map((item, index) => {
                const Icon = verificationIcons[index] ?? BadgeCheck;
                return (
                  <li key={item} className="flex items-center gap-1 font-body text-caption text-slate">
                    <Icon aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 pb-3 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-small text-mist">
            <Link href="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            <Link href="/vehicles" className="transition-colors hover:text-ink">
              Vehicles
            </Link>
            <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            <span className="max-w-xs truncate font-medium text-ink">{vehicle.title}</span>
          </nav>
          <p className="flex items-center gap-3 font-body text-caption text-slate">
            <span className="rounded-sm bg-stone/40 px-2 py-1 tracking-wider text-graphite">
              REF: {vehicle.reference}
            </span>
            <span aria-hidden="true" className="hidden text-mist md:inline">
              •
            </span>
            <span className="hidden md:inline">{vehicle.importLine}</span>
          </p>
        </div>

        <section
          aria-label="Vehicle information"
          className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pb-24"
        >
          {/* Mobile stacks the purchase card below the gallery; desktop keeps
              the purchase card sticky beside the vehicle details. */}
          <div className="grid grid-cols-1 gap-y-12 lg:grid-cols-12 lg:gap-x-8">
            <div className="min-w-0 lg:col-span-8 lg:row-start-1">
              <VehicleGallery
                summary={savedSummary}
                cover={vehicle.gallery.cover}
                angles={vehicle.gallery.angles}
                status={vehicle.gallery.status}
                statusLine={vehicle.gallery.statusLine}
                inspectedLabel={vehicle.gallery.inspectedLabel}
              />
            </div>
            <aside className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
              <VehiclePurchaseCard vehicleId={parsedId.data} vehicle={vehicle} summary={savedSummary} />
            </aside>
            <div className="flex min-w-0 flex-col gap-12 lg:col-span-8 lg:row-start-2">
              <VehicleOverview vehicle={vehicle} />
              <VehicleSpecs vehicle={vehicle} />
              <VehicleEquipment />
              <VehicleDossier />
            </div>
          </div>
        </section>

        <SimilarVehicles currentSlug={parsedId.data} />
        <VehicleMobileConversionBar
          vehicleId={parsedId.data}
          price={vehicle.price}
          priceNote={vehicle.priceNote}
        />
      </article>
    </>
  );
}
