import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ActivityNotification } from "@/components/shared/activity-notification";
import { CompareBar } from "@/components/shared/compare-bar";
import { CookieBanner } from "@/components/shared/cookie-banner";
import { ScrollToTop } from "@/components/shared/scroll-to-top";
import { ToastProvider } from "@/components/shared/toast-provider";
import { WhatsAppFloat } from "@/components/shared/whatsapp-float";
import { ScrollRevealObserver } from "@/features/shared/components/scroll-reveal-observer";
import { unstable_cache } from "next/cache";
import { getVehicles, parseVehicleListSearch } from "@/lib/vehicles";

// DESIGN.md Section 5: the public header and footer are built once here and
// shared by every public screen. The dark header variant is the Home hero
// treatment (Section 5.1); revisit the variant mechanism when more public
// screens land (see docs/TASKS.md). The layout itself is a Server Component;
// interactive utilities (ToastProvider, ScrollRevealObserver,
// ActivityNotification, ScrollToTop, CookieBanner) are isolated in small
// client leaves.
export default async function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const layoutFilters = parseVehicleListSearch({});
  const catalog = await getVehicles(layoutFilters, { limit: 25 });
  const popular = await getVehicles(layoutFilters, { featured: true, limit: 6 });

  return (
    <ToastProvider>
      <SiteHeader catalog={catalog.items} popular={popular.items} />
      <main id="main-content" className="overflow-x-hidden motion-safe:transition-opacity motion-safe:duration-300 motion-safe:ease-design">
        <ScrollRevealObserver />
        {children}
        <ActivityNotification />
        <ScrollToTop />
      </main>
      <SiteFooter />
      <WhatsAppFloat />
      <CompareBar />
      <CookieBanner />
    </ToastProvider>
  );
}
