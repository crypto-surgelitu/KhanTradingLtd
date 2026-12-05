import { JsonLd, createAutoDealerJsonLd } from "@/components/seo/json-ld";
import { AboutHero } from "@/features/about/components/about-hero";
import { AboutProcess } from "@/features/about/components/about-process";
import { AboutStory } from "@/features/about/components/about-story";
import { AboutTeam } from "@/features/about/components/about-team";
import { AboutValues } from "@/features/about/components/about-values";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "About Our Mombasa Car Dealership",
  "Learn about KHANS TRADING Ltd, our vehicle sourcing approach, and how our Mombasa dealership supports buyers across Kenya.",
  "/about",
);

// DESIGN.md Screen 4 — About Us. Server Component; the <main> landmark is
// provided by the (public) layout. Sections follow the approved Stitch export
// in order: hero, story, values, process, team, visit-the-showroom CTA.

export default function AboutPage() {
  return (
    <>
      <JsonLd data={createAutoDealerJsonLd()} />
      <AboutHero />
      <AboutStory />
      <AboutValues />
      <AboutProcess />
      <AboutTeam />
    </>
  );
}
