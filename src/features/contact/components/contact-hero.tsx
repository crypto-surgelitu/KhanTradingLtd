import { MapPin } from "lucide-react";
import {
  HeroSlideshow,
  type HeroSlide,
} from "@/features/shared/components/hero-slideshow";

const CONTACT_HERO_SLIDES: readonly HeroSlide[] = [
  {
    src: "/images/slideshow/contact/slide-1-showroom-arrival.webp",
    alt: "Front view of a black Audi RS6 executive estate with LED daytime running headlamps at dusk",
  },
  {
    src: "/images/slideshow/contact/slide-2-viewing-gallery.webp",
    alt: "Charcoal grey grand touring coupe parked on an open concourse prepared for a private client viewing",
  },
  {
    src: "/images/slideshow/contact/slide-3-concierge-consultation.webp",
    alt: "Metallic grey BMW luxury coupe with illuminated angel-eye headlamps ready for test drive handover",
  },
  {
    src: "/images/slideshow/contact/slide-4-nairobi-fleet.webp",
    alt: "White full-size luxury SUV positioned against dramatic red rock terrain under a clear sky",
  },
];

// DESIGN.md Screen 5 compact page hero: eyebrow, H1, one line and the
// showroom location chip.

export function ContactHero() {
  return (
    <section className="relative overflow-hidden border-b border-graphite bg-ink py-16 sm:py-24">
      <HeroSlideshow
        slides={CONTACT_HERO_SLIDES}
        label="Contact KHANS TRADING Ltd showroom gallery"
        overlayClassName="bg-ink/70"
      />
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-start gap-2 pb-12 px-4 sm:px-6 sm:pb-0 lg:px-8">
        <span className="font-body text-eyebrow uppercase text-champagne">
          Get in Touch
        </span>
        <h1 className="font-heading text-h1 text-white lg:text-h1-lg">
          Contact Us
        </h1>
        <p className="max-w-3xl pt-1 font-body text-body-l text-white/90 lg:text-body-l-lg">
          Speak with our Nairobi showroom team regarding vehicle enquiries,
          viewings, financing, or trade-ins.
        </p>
        <p className="flex items-center gap-2 pt-2 font-body text-small text-champagne">
          <MapPin aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Nairobi Showroom
        </p>
      </div>
    </section>
  );
}
