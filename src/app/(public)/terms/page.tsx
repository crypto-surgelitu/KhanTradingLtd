import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, Home, Scale } from "lucide-react";
import { TermsSections } from "@/features/terms/components/terms-sections";
import { TermsToc } from "@/features/terms/components/terms-toc";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "These terms define the formal standards, rights, and regulatory frameworks governing vehicle browsing, digital reservations, independent inspections, and final commercial conveyance executed with KHANS TRADING Ltd.",
};

// DESIGN.md Section 6, Screen 12B — Terms of Service. Server Component (the
// <main> landmark comes from the (public) layout): a static legal document
// with a sticky index of articles; the export's only interactivity (the
// Download Terms PDF print trigger) is isolated in features/terms/components.
export default function TermsOfServicePage() {
  return (
    <div className="w-full">
      <section aria-labelledby="terms-heading" className="pt-12 pb-12 sm:pb-14 lg:pb-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 font-body text-caption text-slate"
          >
            <Link
              href="/"
              className="flex items-center gap-1.5 transition-colors hover:text-ink"
            >
              <Home aria-hidden="true" className="size-4" strokeWidth={1.5} />
              <span>Home</span>
            </Link>
            <ChevronRight
              aria-hidden="true"
              className="size-4 text-mist"
              strokeWidth={1.5}
            />
            <span className="font-semibold text-ink">Terms of Service</span>
          </nav>

          <div className="flex flex-col gap-6 border-b border-stone pb-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <p className="mb-3 font-body text-eyebrow uppercase text-champagne-dark">
                Legal &amp; Compliance
              </p>
              <h1
                id="terms-heading"
                className="mb-4 font-heading text-h1 text-ink lg:text-h1-lg"
              >
                Terms of Service
              </h1>
              <p className="max-w-2xl font-body text-body-l leading-relaxed text-slate lg:text-body-l-lg">
                These terms define the formal standards, rights, and regulatory
                frameworks governing vehicle browsing, digital reservations,
                independent inspections, and final commercial conveyance
                executed with KHANS TRADING Ltd.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 font-body text-caption text-ink shadow-sm">
                <Clock
                  aria-hidden="true"
                  className="size-4 text-champagne"
                  strokeWidth={1.5}
                />
                <span>
                  Last updated: <strong className="font-semibold">[DATE]</strong>
                </span>
              </p>
              <p className="flex items-center gap-2 rounded-full bg-champagne-tint px-3 py-1.5 font-body text-caption text-ink">
                <Scale
                  aria-hidden="true"
                  className="size-4 text-champagne-dark"
                  strokeWidth={1.5}
                />
                <span>Governed by Laws of Kenya</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Terms of Service document" className="pb-14 sm:pb-18 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <TermsToc />
            <TermsSections />
          </div>
        </div>
      </section>
    </div>
  );
}
