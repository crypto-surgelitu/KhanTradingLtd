import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BadgeCheck, ChevronRight, FileText, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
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

export const metadata: Metadata = {
  title: "Vehicle Details",
  description:
    "Inspect verified mileage, full specifications, equipment list and reservation options at KHANS TRADING Ltd.",
};

// AGENTS.md Section 7: validate the route boundary with Zod before the id is
// used — it is interpolated into /vehicles/[id]/reserve and /book links, so
// only plain slug segments may pass (dots, slashes or encoding must 404
// before they can alter a link target). Mirrors SLUG_PATTERN in
// src/hooks/use-saved-vehicles.ts (second use; share at the third).
const vehicleIdSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);

const verificationIcons = [BadgeCheck, FileText, ShieldCheck] as const;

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

function buildVehicleJsonLd(vehicle: Awaited<ReturnType<typeof getVehicleBySlug>>) {
  if (!vehicle) return "";
  const availability =
    vehicle.gallery.status === "in_stock"
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";
  return (
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Car",
      name: vehicle.title,
      brand: { "@type": "Brand", name: vehicle.make },
      model: vehicle.trim ? `${vehicle.model} ${vehicle.trim}` : vehicle.model,
      vehicleModelDate: String(vehicle.year),
      mileageFromOdometer: {
        "@type": "QuantitativeValue",
        value: vehicle.mileageKm,
        unitCode: "KMT",
      },
      vehicleTransmission: vehicle.transmission,
      fuelType: vehicle.fuelType,
      offers: {
        "@type": "Offer",
        priceCurrency: "KES",
        price: vehicle.price,
        availability,
        seller: { "@type": "Organization", name: siteConfig.name },
      },
      // "<" is escaped so the JSON can never terminate the script element
      // early (AGENTS.md Section 13: sanitise dangerouslySetInnerHTML
      // content).
    }).replace(/</g, "\u003c")
  );
}

export default async function VehicleDetailPage({
  params,
}: Readonly<{ params: { id: string } }>) {
  // AGENTS.md Section 7: validate the route boundary before the id is used.
  const parsedId = vehicleIdSchema.safeParse(params.id);
  if (!parsedId.success) notFound();

  const vehicle = await getVehicleBySlug(parsedId.data);
  if (!vehicle) notFound();

  // One saved-vehicle summary feeds both hearts on this screen (gallery and
  // purchase card) — the Phase D2 localStorage store snapshots card data.
  const savedSummary = toSavedSummary(vehicle);

  const vehicleJsonLd = buildVehicleJsonLd(vehicle);

  return (
    <>
      <script
        type="application/ld+json"
        // Serialised from the DB record above; no user input reaches this
        // markup, and "<" is escaped so the script element cannot be
        // terminated early.
        dangerouslySetInnerHTML={{ __html: vehicleJsonLd }}
      />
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
          {/* Mobile: gallery, then the purchase card, then the detail sections
              (task rule: sidebar stacks below the gallery). Desktop: 8/4 grid
              with the card sticky across both rows. */}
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
