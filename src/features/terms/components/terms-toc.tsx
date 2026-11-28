import { ArrowRight, Building2, Gavel, Mail, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { TermsPrintButton } from "@/features/terms/components/terms-print-button";

// DESIGN.md Section 6, Screen 12B — the export's sticky "Index of Articles"
// sidebar (09 articles, Download Terms PDF utility) plus its dark Corporate
// Legal Desk card. Business details come from siteConfig placeholders only.
// The export hides the sidebar below lg; it stacks above the document here so
// the contents stay reachable on mobile (same treatment as /cookie-policy).

const articles = [
  { id: "section-01", number: "01.", label: "Using This Website" },
  { id: "section-02", number: "02.", label: "Listings & Pricing Accuracy" },
  { id: "section-03", number: "03.", label: "Reservations & Deposits" },
  { id: "section-04", number: "04.", label: "Payments & Asset Finance" },
  { id: "section-05", number: "05.", label: "Viewings & Test Drives" },
  { id: "section-06", number: "06.", label: "Inspections & NTSA Logbooks" },
  { id: "section-07", number: "07.", label: "Liability & Warranties" },
  { id: "section-08", number: "08.", label: "Governing Law & Disputes" },
  { id: "section-09", number: "09.", label: "Contact & Showroom Desk" },
] as const;

export function TermsToc() {
  return (
    <aside
      aria-label="Terms of Service contents and contacts"
      className="space-y-6 lg:col-span-4 lg:sticky lg:top-28"
    >
      <nav aria-label="Index of articles" className="rounded-md border border-stone bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone pb-4">
          <h2 className="font-body text-eyebrow uppercase text-slate">Index of Articles</h2>
          <span className="font-body text-caption text-mist">09 Sections</span>
        </div>
        <ul className="flex flex-col gap-1 py-4 font-body text-small">
          {articles.map((article) => (
            <li key={article.id}>
              <a
                href={`#${article.id}`}
                className="flex min-h-11 items-center justify-between rounded-sm px-3 py-2.5 text-slate transition-colors hover:bg-champagne-tint/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="truncate">
                  <strong className="mr-1.5 font-semibold text-champagne-dark">
                    {article.number}
                  </strong>
                  {article.label}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-mist"
                  strokeWidth={1.5}
                />
              </a>
            </li>
          ))}
        </ul>
        <div className="border-t border-stone pt-4">
          <TermsPrintButton />
        </div>
      </nav>

      <div className="space-y-4 rounded-md bg-graphite p-6 text-white">
        <div className="flex items-center gap-2 text-champagne">
          <Gavel aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <h2 className="font-body text-eyebrow uppercase">Corporate Legal Desk</h2>
        </div>
        <p className="font-body text-small text-stone">
          Direct institutional inquiries, contractual clarification, or
          commercial asset financing clearances:
        </p>
        <div className="space-y-2 font-body text-caption">
          <p className="flex items-center gap-2">
            <Mail aria-hidden="true" className="size-4 shrink-0 text-champagne" strokeWidth={1.5} />
            <a
              href={siteConfig.links.email}
              className="font-medium text-white transition-colors hover:text-champagne"
            >
              {siteConfig.email}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Phone aria-hidden="true" className="size-4 shrink-0 text-champagne" strokeWidth={1.5} />
            <a
              href={siteConfig.links.phone}
              className="font-medium text-white transition-colors hover:text-champagne"
            >
              {siteConfig.phone}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Building2 aria-hidden="true" className="size-4 shrink-0 text-champagne" strokeWidth={1.5} />
            <span className="text-mist">Commercial Registry: Nairobi, Kenya</span>
          </p>
        </div>
      </div>
    </aside>
  );
}
