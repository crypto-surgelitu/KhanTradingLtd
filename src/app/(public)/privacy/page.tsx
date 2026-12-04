import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, Home } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy policy information for KHANS TRADING Ltd. The content on this page is pending approval.",
};

const sections = [
  { id: "introduction", title: "Introduction" },
  { id: "data-we-collect", title: "Data We Collect" },
  { id: "how-we-use-it", title: "How We Use It" },
  { id: "data-sharing", title: "Data Sharing" },
  { id: "your-rights", title: "Your Rights" },
  { id: "contact", title: "Contact" },
];

const placeholderCopy =
  "Policy details for this section will be added by KHANS TRADING Ltd.";

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full">
      <section aria-labelledby="privacy-heading" className="pt-12 pb-12 sm:pb-14 lg:pb-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 font-body text-caption text-slate"
          >
            <Link href="/" className="flex items-center gap-2 transition-colors hover:text-ink">
              <Home aria-hidden="true" className="size-5" strokeWidth={1.5} />
              <span>Home</span>
            </Link>
            <ChevronRight
              aria-hidden="true"
              className="size-5 text-mist"
              strokeWidth={1.5}
            />
            <span className="font-semibold text-ink">Privacy Policy</span>
          </nav>

          <div className="flex flex-col gap-6 border-b border-stone pb-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <p className="mb-3 font-body text-eyebrow uppercase text-champagne-dark">
                Legal &amp; Compliance
              </p>
              <h1
                id="privacy-heading"
                className="mb-4 font-heading text-h1 text-ink lg:text-h1-lg"
              >
                Privacy Policy
              </h1>
              <p className="max-w-3xl font-body text-body-l leading-relaxed text-slate lg:text-body-l-lg">
                This page is reserved for KHANS TRADING Ltd&apos;s approved
                privacy policy.
              </p>
            </div>

            <p className="flex items-center gap-2 rounded-full bg-white px-3 py-1 font-body text-caption text-ink shadow-sm">
              <Clock
                aria-hidden="true"
                className="size-5 text-champagne"
                strokeWidth={1.5}
              />
              <span>
                Last updated: <strong className="font-semibold">[DATE]</strong>
              </span>
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Privacy Policy document" className="pb-14 sm:pb-18 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <nav
              aria-label="Privacy Policy sections"
              className="lg:sticky lg:top-24 lg:col-span-4"
            >
              <h2 className="mb-4 font-heading text-h3 text-ink">On this page</h2>
              <ol className="flex flex-col gap-3 border-l border-stone pl-4">
                {sections.map((section) => (
                  <li key={section.id}>
                    <Link
                      href={`#${section.id}`}
                      className="font-body text-small text-slate transition-colors hover:text-ink"
                    >
                      {section.title}
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>

            <article className="flex flex-col gap-8 lg:col-span-8">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-heading`}
                  className="scroll-mt-24 border-b border-stone pb-8 last:border-b-0"
                >
                  <h2
                    id={`${section.id}-heading`}
                    className="mb-3 font-heading text-h2 text-ink"
                  >
                    {section.title}
                  </h2>
                  <p className="font-body text-body leading-relaxed text-slate">
                    {placeholderCopy}
                  </p>
                </section>
              ))}
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
