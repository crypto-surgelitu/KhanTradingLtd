import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: { absolute: "Page Not Found | KHANS TRADING Ltd" },
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader variant="light" />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex max-w-2xl flex-col items-center gap-5 text-center">
          <p className="font-body text-eyebrow uppercase text-champagne-dark">
            404 · Page not found
          </p>
          <h1 className="font-heading text-h1 text-ink lg:text-h1-lg">
            We couldn&apos;t find that page.
          </h1>
          <p className="font-body text-body text-slate">
            The page may have moved or the address may be incorrect.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-sm bg-ink px-5 font-body text-small font-medium text-white transition-colors hover:bg-graphite"
            >
              Return home
            </Link>
            <Link
              href="/vehicles"
              className="inline-flex min-h-11 items-center justify-center rounded-sm border border-stone bg-white px-5 font-body text-small font-medium text-ink transition-colors hover:bg-ivory"
            >
              Browse vehicles
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
