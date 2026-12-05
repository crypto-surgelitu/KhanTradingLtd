import { showroomCoordinates, siteConfig } from "@/config/site";
import { absoluteSiteUrl } from "@/lib/seo";

type JsonLdProps = {
  data: Record<string, unknown>;
};

export function JsonLd({ data }: JsonLdProps) {
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}

export function createAutoDealerJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: siteConfig.name,
    url: absoluteSiteUrl("/"),
    ...(siteConfig.phone !== "[PHONE]"
      ? { telephone: siteConfig.phone }
      : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Mombasa",
      addressCountry: "KE",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: showroomCoordinates.latitude,
      longitude: showroomCoordinates.longitude,
    },
  };
}
