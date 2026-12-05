import { JsonLd, createAutoDealerJsonLd } from "@/components/seo/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { SectionHeader } from "@/components/shared/section-header";
import { VehicleCard } from "@/components/shared/vehicle-card";
import { BodyTypeTiles } from "@/features/home/components/body-type-tiles";
import { BrowseByMake } from "@/features/home/components/browse-by-make";
import { CollectionPanels } from "@/features/home/components/collection-panels";
import { FaqSection } from "@/features/home/components/faq-section";
import { HeroSection } from "@/features/home/components/hero-section";
import { HowBuyingWorks } from "@/features/home/components/how-buying-works";
import { SellTradeBand } from "@/features/home/components/sell-trade-band";
import { TrustStrip } from "@/features/home/components/trust-strip";
import { VisitUsSection } from "@/features/home/components/visit-us-section";
import { WhyChooseUs } from "@/features/home/components/why-choose-us";
import { getVehicles, parseVehicleListSearch } from "@/lib/vehicles";

export const metadata = createPageMetadata(
  "New & Used Cars for Sale in Mombasa",
  "Browse new and used cars for sale in Mombasa, Kenya. Explore the KHANS TRADING Ltd vehicle inventory and find a car that suits your needs.",
  "/",
);

// DESIGN.md Screen 1 — Home. Sections in the specified order, server-rendered
// (ARCHITECTURE.md Section 4). Vehicle data comes from the Prisma-backed
// queries in src/lib/vehicles.ts (Phase 3 mock-to-DB swap); the heart state is
// the visitor's localStorage saved list (Phase D2 pivot).
export default async function HomePage() {
  const homeFilters = parseVehicleListSearch({});
  const [featured, recent] = await Promise.all([
    getVehicles(homeFilters, { featured: true, limit: 8 }),
    getVehicles(homeFilters, { limit: 4 }),
  ]);
  return (
    <>
      <JsonLd data={createAutoDealerJsonLd()} />
      <HeroSection />
      <TrustStrip />
      <BodyTypeTiles />

      <section className="bg-ivory pt-8 pb-16 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Curated Selection"
            title="Featured vehicles"
            viewAllHref="/vehicles"
          />
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.items.map((vehicle) => (
              <li key={vehicle.slug}>
                <VehicleCard vehicle={vehicle} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CollectionPanels />
      <BrowseByMake />
      <HowBuyingWorks />
      <SellTradeBand />

      <section className="bg-ivory py-14 sm:py-18 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Just Landed"
            title="New arrivals"
            viewAllHref="/vehicles"
          />
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recent.items.map((vehicle) => (
              <li key={vehicle.slug}>
                <VehicleCard vehicle={vehicle} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <WhyChooseUs />
      <FaqSection />
      <VisitUsSection />
    </>
  );
}
