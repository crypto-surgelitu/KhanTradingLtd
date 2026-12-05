import type { Metadata } from "next";
import { env } from "@/lib/env";
import { siteConfig } from "@/config/site";

export const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function absoluteSiteUrl(path: string): string {
  return new URL(path, siteUrl).toString();
}

export function createPageMetadata(
  title: string,
  description: string,
  canonicalPath: string,
): Metadata {
  const brandedTitle = `${title} | ${siteConfig.name}`;

  return {
    title,
    description,
    alternates: { canonical: absoluteSiteUrl(canonicalPath) },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: "en_KE",
      title: brandedTitle,
      description,
      url: absoluteSiteUrl(canonicalPath),
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
    },
  };
}
