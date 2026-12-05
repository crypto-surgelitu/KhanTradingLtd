import Link from "next/link";
import { Home, Search, SearchX } from "lucide-react";
import { FaqAccordion } from "@/features/faq/components/faq-accordion";
import { FaqCta } from "@/features/faq/components/faq-cta";
import { HowToBuySteps } from "@/features/faq/components/how-to-buy-steps";
import { faqCategories, searchFaq } from "@/features/faq/components/faq-mocks";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "FAQ and How to Buy",
  "Everything you need to know about purchasing, vehicle inspection, financing, trade-in valuations, and handover at Khans Trading Ltd.",
  "/faq",
);

const popularSearches = [
  "Deposit refund policy",
  "Logbook transfer TIMS",
  "Trade-in appraisal",
  "Asset finance partners",
  "Import timeline",
] as const;

type FaqPageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

// DESIGN.md Section 6, Screen 10 — FAQ and How to Buy. Server Component (the
// <main> landmark comes from the (public) layout): the search is a plain GET
// form filtered server-side over static content, and every question toggles
// with zero-JS <details> accordions. SAMPLE question content lives in
// features/faq/components/faq-mocks.ts, transcribed from the Stitch export.
export default function FaqPage({ searchParams }: FaqPageProps) {
  const rawQuery = searchParams?.q;
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  const categories = searchFaq(faqCategories, query);
  const resultCount = categories.reduce(
    (total, category) => total + category.items.length,
    0,
  );
  const visibleCategories = categories.filter(
    (category) => category.items.length > 0,
  );

  return (
    <div className="w-full">
      <section aria-label="Breadcrumb" className="pt-12 pb-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-small text-slate">
            <Link href="/" className="flex items-center gap-1.5 transition-colors hover:text-ink">
              <Home aria-hidden="true" className="size-4" strokeWidth={1.5} />
              <span>Home</span>
            </Link>
            <span aria-hidden="true" className="text-stone">/</span>
            <span className="font-medium text-ink">FAQ &amp; How to Buy</span>
          </nav>
        </div>
      </section>

      <section aria-labelledby="faq-hero-heading" className="relative overflow-hidden pb-14 sm:pb-18 lg:pb-24">
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-20 size-96 rounded-full bg-champagne-tint/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/4 size-72 rounded-full bg-stone/30 blur-2xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="mb-3 block font-body text-eyebrow uppercase text-champagne-dark">
              Knowledge Base &amp; Guidance
            </span>
            <h1 id="faq-hero-heading" className="mb-5 font-heading text-h1 text-ink lg:text-h1-lg">
              Frequently Asked Questions &amp; Buying Guide
            </h1>
            <p className="max-w-2xl font-body text-body-l leading-relaxed text-slate lg:text-body-l-lg">
              Everything you need to know about purchasing, vehicle inspection,
              financing, trade-in valuations, and handover at Khans Trading Ltd.
            </p>
          </div>

          <form action="/faq" method="get" className="mt-10 max-w-2xl">
            <label htmlFor="faq-search-input" className="sr-only">
              Search frequently asked questions
            </label>
            <div className="flex items-center gap-2 rounded-md bg-white p-2 shadow-md">
              <Search aria-hidden="true" className="ml-3 size-5 shrink-0 text-mist" strokeWidth={1.5} />
              <input
                id="faq-search-input"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Search questions, e.g. reservation deposit, NTSA logbook transfer, bank finance..."
                className="w-full min-w-0 border-0 bg-transparent px-3 py-2 font-body text-body text-ink placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
              <button
                type="submit"
                className="h-12 shrink-0 rounded-sm bg-ink px-6 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
              >
                Search
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 font-body text-caption text-mist">Popular:</span>
              {popularSearches.map((term) => (
                <button
                  key={term}
                  type="submit"
                  name="q"
                  value={term}
                  className="min-h-11 rounded-full bg-white px-4 font-body text-small text-slate transition-colors hover:bg-stone/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:min-h-10"
                >
                  {term}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      <HowToBuySteps />

      <section id="faq" aria-labelledby="faq-heading" className="py-14 sm:py-18 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <span className="mb-2 block font-body text-eyebrow uppercase text-champagne-dark">
              Direct Answers
            </span>
            <h2 id="faq-heading" className="font-heading text-h2 text-ink lg:text-h2-lg">
              Clear answers to common questions
            </h2>
          </div>

          <nav aria-label="FAQ categories" className="mb-10 flex gap-2 overflow-x-auto pb-4">
            {faqCategories.map((category) => (
              <a
                key={category.id}
                href={`#faq-${category.id}`}
                className="flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-md border border-stone bg-white px-5 font-body text-button text-slate transition-colors hover:bg-stone/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span>{category.label}</span>
                <span className="flex size-5 items-center justify-center rounded-full bg-stone/50 font-body text-caption text-slate">
                  {category.items.length}
                </span>
              </a>
            ))}
          </nav>

          {query ? (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-md bg-white p-5 shadow-sm">
              <p aria-live="polite" className="font-body text-body text-slate">
                {resultCount === 0
                  ? `No questions match “${query}”.`
                  : `${resultCount} question${resultCount === 1 ? "" : "s"} match “${query}”.`}
              </p>
              <Link
                href="/faq"
                className="inline-flex min-h-11 items-center rounded-sm border border-stone bg-white px-5 font-body text-button text-ink transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Clear search
              </Link>
            </div>
          ) : null}

          {resultCount === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center rounded-md border border-stone bg-white px-6 py-14 text-center">
              <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-champagne-tint text-champagne-dark">
                <SearchX aria-hidden="true" className="size-6" strokeWidth={1.5} />
              </span>
              <p className="mb-6 font-body text-body text-slate">
                No answers matched your search. Try a shorter phrase, or clear
                the search to browse every category.
              </p>
              <Link
                href="/faq"
                className="inline-flex h-12 items-center rounded-sm bg-ink px-6 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
              >
                Clear search
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-12">
              {visibleCategories.map((category) => (
                <section
                  key={category.id}
                  id={`faq-${category.id}`}
                  aria-labelledby={`faq-${category.id}-heading`}
                >
                  <h2
                    id={`faq-${category.id}-heading`}
                    className="mb-5 font-heading text-h3 text-ink lg:text-h3-lg"
                  >
                    {category.label}
                  </h2>
                  <FaqAccordion items={category.items} />
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      <FaqCta />
    </div>
  );
}
