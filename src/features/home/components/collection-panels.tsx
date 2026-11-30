import Image from "next/image";
import Link from "next/link";
import {
  Bus,
  Car,
  CarFront,
  CarTaxiFront,
  Gem,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { buttonVariants } from "@/components/ui/button";

type CategoryPanel = {
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  exploreHref: string;
  icon: LucideIcon;
};

// All 6 categories from "Browse by body type" (SUV, Luxury, Sedan, Hatchback,
// Pickup, Van) using the same Lucide icons for visual consistency.
const panels: readonly CategoryPanel[] = [
  {
    image: "/images/home/collection-suv-crossovers.webp",
    imageAlt:
      "A dark metallic SUV driving on a scenic Kenyan highland road at golden hour, dramatic landscape, editorial automotive photography",
    eyebrow: "Built for the Road",
    title: "SUVs and Crossovers",
    exploreHref: "/vehicles?body_type=suv",
    icon: Car,
  },
  {
    image: "/images/home/collection-luxury.webp",
    imageAlt:
      "A flagship luxury sedan parked in a dimly lit architectural concrete gallery with warm champagne accent lighting, editorial automotive photography",
    eyebrow: "Executive Presence",
    title: "Luxury Collection",
    exploreHref: "/vehicles?body_type=luxury",
    icon: Gem,
  },
  {
    image: "/images/home/vehicle-mercedes-c200.webp",
    imageAlt:
      "Obsidian black executive sedan profiled in a modern architectural courtyard",
    eyebrow: "Refined Daily Drive",
    title: "Executive Sedans",
    exploreHref: "/vehicles?body_type=sedan",
    icon: CarFront,
  },
  {
    image: "/images/home/vehicle-golf-gti.webp",
    imageAlt:
      "Performance hatchback with sculpted alloy wheels parked in a clean urban studio",
    eyebrow: "Agile & Responsive",
    title: "Hatchbacks",
    exploreHref: "/vehicles?body_type=hatchback",
    icon: CarTaxiFront,
  },
  {
    image: "/images/home/vehicle-hilux.webp",
    imageAlt:
      "Double-cab 4WD pickup truck ready for utility and upcountry terrain",
    eyebrow: "Commanding Utility",
    title: "Pickups & Double Cabs",
    exploreHref: "/vehicles?body_type=pickup",
    icon: Truck,
  },
  {
    image: "/images/home/vehicle-toyota-alphard.webp",
    imageAlt:
      "First-class executive MPV and passenger van parked outside a private terminal",
    eyebrow: "Spacious Comfort",
    title: "Vans & Executive MPVs",
    exploreHref: "/vehicles?body_type=van",
    icon: Bus,
  },
];

// Expanded horizontal snap-scrolling category showcase: 1 card visible on
// mobile, 2 on tablet, and 3-4 on desktop, with ScrollRevealObserver entrance
// animations and hover scale + shadow.
export function CollectionPanels() {
  return (
    <section
      aria-label="Explore by Category"
      className="bg-ivory py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Find Your Perfect Match"
          title="Explore by Category"
          viewAllHref="/vehicles"
        />

        <div className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
          {panels.map((panel) => {
            const Icon = panel.icon;
            return (
              <article
                key={panel.title}
                data-reveal
                className="group relative flex aspect-panel w-full shrink-0 snap-start items-end overflow-hidden rounded-md border border-stone/20 transition-all duration-300 ease-design hover:border-champagne/40 hover:shadow-lg motion-safe:hover:scale-103 motion-reduce:transition-none sm:w-1/2 lg:w-1/3"
              >
                <Image
                  src={panel.image}
                  alt={panel.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 32px)"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-design motion-safe:group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-ink/55 transition-colors duration-300 group-hover:bg-ink/45"
                />
                <div className="relative z-10 flex w-full flex-col gap-3 p-6">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-8 items-center justify-center rounded-full border border-champagne/40 bg-ink/70 text-champagne">
                      <Icon
                        aria-hidden="true"
                        className="size-4 text-champagne"
                        strokeWidth={1.5}
                      />
                    </span>
                    <p className="font-body text-eyebrow uppercase text-champagne">
                      {panel.eyebrow}
                    </p>
                  </div>
                  <h3 className="font-heading text-h3 text-white lg:text-h3-lg">
                    {panel.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={panel.exploreHref}
                      className={buttonVariants({ variant: "accent" })}
                    >
                      Explore
                    </Link>
                    <Link
                      href="/vehicles"
                      className={buttonVariants({ variant: "ghostWhite" })}
                    >
                      View inventory
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
