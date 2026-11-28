import { ArrowRight, Headset, Mail, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { CookiePreferencesButton } from "@/features/cookies/components/cookie-preferences-button";

// DESIGN.md Section 6, Screen 12B — sticky table of contents with the Manage
// Preferences trigger, plus the export's Compliance Desk contact card.
// Business details come from siteConfig placeholders only.

const contents = [
  { id: "section-01", number: "01.", label: "What Are Cookies" },
  { id: "section-02", number: "02.", label: "How We Use Cookies" },
  { id: "section-03", number: "03.", label: "Cookie Categories & Audit" },
  { id: "section-04", number: "04.", label: "Third-Party Cookies" },
  { id: "section-05", number: "05.", label: "Managing Preferences" },
  { id: "section-06", number: "06.", label: "Browser Controls" },
  { id: "section-07", number: "07.", label: "Policy Updates & Contact" },
] as const;

export function CookieToc() {
  return (
    <aside
      aria-label="Cookie Policy contents and contacts"
      className="space-y-6 lg:col-span-4 lg:sticky lg:top-28"
    >
      <div className="rounded-md bg-ivory p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4">
          <h2 className="font-body text-eyebrow uppercase text-slate">Contents</h2>
          <span className="font-body text-caption text-mist">7 Sections</span>
        </div>
        <ul className="flex flex-col gap-2.5 font-body text-small">
          {contents.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="group flex min-h-11 items-center justify-between py-1 text-ink transition-colors hover:text-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="flex items-center gap-2.5">
                  <span className="font-body text-caption font-semibold text-mist transition-colors group-hover:text-champagne-dark">
                    {item.number}
                  </span>
                  <span>{item.label}</span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                  strokeWidth={1.5}
                />
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-6 border-t border-stone pt-6">
          <CookiePreferencesButton
            label="Manage Preferences"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-ink font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-md bg-stone/30 p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-champagne-tint text-champagne-dark">
            <Headset aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </span>
          <div>
            <h2 className="font-heading text-h3 lg:text-h3-lg text-ink">
              Compliance Desk
            </h2>
            <p className="font-body text-caption text-slate">
              Office of the Data Protection Officer
            </p>
          </div>
        </div>
        <p className="font-body text-small text-slate">
          Have questions regarding our tracking architecture or wish to request
          immediate telemetry purge? Reach our legal team:
        </p>
        <div className="space-y-2 font-body text-small text-ink">
          <p className="flex items-center gap-2.5">
            <Mail aria-hidden="true" className="size-5 shrink-0 text-champagne-dark" strokeWidth={1.5} />
            <a href={siteConfig.links.email} className="font-medium transition-colors hover:text-champagne-dark">
              {siteConfig.email}
            </a>
          </p>
          <p className="flex items-center gap-2.5">
            <Phone aria-hidden="true" className="size-5 shrink-0 text-champagne-dark" strokeWidth={1.5} />
            <a href={siteConfig.links.phone} className="font-medium transition-colors hover:text-champagne-dark">
              {siteConfig.phone}
            </a>
          </p>
        </div>
      </div>
    </aside>
  );
}
