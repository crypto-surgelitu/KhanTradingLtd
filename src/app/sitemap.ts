import type { MetadataRoute } from "next";
import { getVehicles, parseVehicleListSearch } from "@/lib/vehicles";
import { absoluteSiteUrl } from "@/lib/seo";

type StaticRoute = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
};

const STATIC_PUBLIC_ROUTES: StaticRoute[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/vehicles", changeFrequency: "daily", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/book-viewing", changeFrequency: "monthly", priority: 0.6 },
  { path: "/request-vehicle", changeFrequency: "monthly", priority: 0.5 },
  { path: "/sell-or-trade", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/saved-vehicles", changeFrequency: "monthly", priority: 0.3 },
  { path: "/compare", changeFrequency: "monthly", priority: 0.3 },
  { path: "/track", changeFrequency: "monthly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const filters = parseVehicleListSearch({});
  const firstPage = await getVehicles(filters);
  const laterPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.pageCount - 1) }, (_, index) =>
      getVehicles({ ...filters, page: index + 2 }),
    ),
  );
  const vehicles = [firstPage, ...laterPages].flatMap((page) => page.items);

  return [
    ...STATIC_PUBLIC_ROUTES.map((route) => ({
      url: absoluteSiteUrl(route.path),
      lastModified: new Date(),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...vehicles.map((vehicle) => ({
      url: absoluteSiteUrl(`/vehicles/${vehicle.slug}`),
      lastModified: new Date(vehicle.listedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
