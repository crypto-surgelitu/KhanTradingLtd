import {
  HeroSlideshow,
  type HeroSlide,
} from "@/features/shared/components/hero-slideshow";

const ABOUT_HERO_SLIDES: readonly HeroSlide[] = [
  {
    src: "/images/slideshow/about/slide-1-heritage-showroom.webp",
    alt: "Curated collection of white luxury performance vehicles displayed inside a private dimly lit showroom gallery",
  },
  {
    src: "/images/slideshow/about/slide-2-inspection-precision.webp",
    alt: "Crimson luxury performance coupe parked outside a contemporary glass-walled automotive showroom",
  },
  {
    src: "/images/slideshow/about/slide-3-cabin-craftsmanship.webp",
    alt: "Side profile of a metallic blue executive coupe showcasing precision alloy wheels and clean bodywork lines",
  },
  {
    src: "/images/slideshow/about/slide-4-handover-excellence.webp",
    alt: "Matte graphite grand touring coupe prepared for delivery along a scenic overlook at sunset",
  },
];

// DESIGN.md Screen 4 compact page hero: ink band with a champagne eyebrow,
// the H1 and one line of copy.

export function AboutHero() {
  return (
    <section className="relative overflow-hidden border-b border-graphite bg-ink py-16 sm:py-24">
      <HeroSlideshow
        slides={ABOUT_HERO_SLIDES}
        label="About KHANS TRADING Ltd showroom gallery"
        overlayClassName="bg-ink/70"
      />
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-start gap-2 pb-12 px-4 sm:px-6 sm:pb-0 lg:px-8">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="block size-2 rounded-full bg-champagne" />
          <span className="font-body text-eyebrow uppercase text-champagne">
            Our Heritage &amp; Mission
          </span>
        </div>
        <h1 className="font-heading text-h1 text-white lg:text-h1-lg">
          About KHANS TRADING Ltd
        </h1>
        <p className="max-w-3xl pt-1 font-body text-body-l text-white/90 lg:text-body-l-lg">
          Curating exceptional motor vehicles with uncompromising standards of
          provenance, inspection, and client integrity.
        </p>
      </div>
    </section>
  );
}
