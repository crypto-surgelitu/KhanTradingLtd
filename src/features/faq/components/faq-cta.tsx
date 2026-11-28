import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

// DESIGN.md Section 6, Screen 10 — the export's graphite "Concierge Assistance"
// contact band. Business details come from siteConfig placeholders only.

export function FaqCta() {
  return (
    <section
      aria-labelledby="faq-cta-heading"
      className="relative overflow-hidden bg-graphite py-14 text-white sm:py-18 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -bottom-20 size-80 rounded-full bg-champagne/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="mb-3 block font-body text-eyebrow uppercase text-champagne">
              Concierge Assistance
            </span>
            <h2
              id="faq-cta-heading"
              className="mb-4 font-heading text-h2 text-white lg:text-h2-lg"
            >
              Still have questions or need specific vehicle guidance?
            </h2>
            <p className="mb-6 font-body text-body text-mist">
              Our automotive sales advisors and finance specialists in Nairobi
              are available Monday through Saturday to assist with tailored
              advice, custom importation queries, and bank financing
              pre-approvals.
            </p>
            <ul className="flex flex-wrap items-center gap-4 font-body text-small text-stone">
              <li className="flex items-center gap-2">
                <Phone aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
                <a href={siteConfig.links.phone} className="transition-colors hover:text-white">
                  {siteConfig.phone}
                </a>
              </li>
              <li aria-hidden="true" className="text-mist">
                &bull;
              </li>
              <li className="flex items-center gap-2">
                <Mail aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
                <a href={siteConfig.links.email} className="transition-colors hover:text-white">
                  {siteConfig.email}
                </a>
              </li>
              <li aria-hidden="true" className="text-mist">
                &bull;
              </li>
              <li className="flex items-start gap-2">
                <MapPin aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
                <span>{siteConfig.address}</span>
              </li>
            </ul>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-4 sm:flex-row sm:items-center lg:flex-col xl:flex-row">
            <a
              href={siteConfig.links.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-champagne px-6 font-body text-button text-ink shadow-sm transition-colors hover:bg-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
            >
              <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
              <span>Message on WhatsApp</span>
            </a>
            <a
              href={siteConfig.links.phone}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-white/20 px-6 font-body text-button text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
            >
              <Phone aria-hidden="true" className="size-5" strokeWidth={1.5} />
              <span>Call Showroom Desk</span>
            </a>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center rounded-sm bg-ink px-6 font-body text-button text-stone transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
            >
              <span>Book Showroom Viewing</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
