import type { Metadata } from "next";
import Link from "next/link";
import { Home, RefreshCw, Shield, ShieldCheck } from "lucide-react";
import { CookiePolicySections } from "@/features/cookies/components/cookie-policy-sections";
import { CookieToc } from "@/features/cookies/components/cookie-toc";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Transparent insights into how KHANS TRADING Ltd uses cookies and tracking technologies to ensure seamless vehicle reservations, protect user accounts, and maintain compliance under the Kenya Data Protection Act, 2019.",
};

// DESIGN.md Section 6, Screen 12B — Cookie Policy. Server Component (the
// <main> landmark comes from the (public) layout): a static legal document
// with a sticky table of contents; the only interactivity (the Cookie
// Preferences modal) is isolated in features/cookies/components.
export default function CookiePolicyPage() {
  return (
    <div className="w-full">
      <section aria-labelledby="cookie-policy-heading" className="pt-12 pb-12 sm:pb-14 lg:pb-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 font-body text-caption text-slate">
            <Link href="/" className="flex items-center gap-1.5 transition-colors hover:text-ink">
              <Home aria-hidden="true" className="size-4" strokeWidth={1.5} />
              <span>Home</span>
            </Link>
            <span aria-hidden="true" className="text-mist">/</span>
            <span className="font-semibold text-ink">Cookie Policy</span>
          </nav>

          <div className="max-w-4xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-champagne-tint px-3 py-1">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-champagne-dark" />
              <span className="font-body text-eyebrow uppercase text-champagne-dark">
                Legal &amp; Compliance
              </span>
            </p>
            <h1
              id="cookie-policy-heading"
              className="mb-4 font-heading text-h1 text-ink lg:text-h1-lg"
            >
              Cookie Policy
            </h1>
            <p className="mb-6 max-w-3xl font-body text-body-l leading-relaxed text-slate lg:text-body-l-lg">
              Transparent insights into how KHANS TRADING Ltd uses cookies and
              tracking technologies to ensure seamless vehicle reservations,
              protect user accounts, and maintain compliance under the Kenya
              Data Protection Act, 2019.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <p className="flex items-center gap-2 rounded-sm bg-white px-3.5 py-1.5 shadow-sm">
                <RefreshCw aria-hidden="true" className="size-5 text-slate" strokeWidth={1.5} />
                <span className="font-body text-caption text-slate">
                  Last updated: <strong className="font-semibold text-ink">[DATE]</strong>
                </span>
              </p>
              <p className="flex items-center gap-2 rounded-sm bg-white px-3.5 py-1.5 shadow-sm">
                <ShieldCheck aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
                <span className="font-body text-caption font-medium text-ink">
                  ODPC Compliant (Kenya)
                </span>
              </p>
              <p className="flex items-center gap-2 rounded-sm bg-white px-3.5 py-1.5 shadow-sm">
                <Shield aria-hidden="true" className="size-5 text-champagne-dark" strokeWidth={1.5} />
                <span className="font-body text-caption text-slate">
                  Consent Lifecycle: <strong className="font-semibold text-ink">12 Months</strong>
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Cookie Policy document" className="bg-white py-14 sm:py-18 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <CookieToc />
            <CookiePolicySections />
          </div>
        </div>
      </section>
    </div>
  );
}
