import type { ReactNode } from "react";
import {
  CalendarCheck,
  ClipboardCheck,
  Cloud,
  Compass,
  Gauge,
  Globe,
  Heart,
  LineChart,
  Lock,
  Megaphone,
  MousePointerClick,
  SearchCheck,
  Shield,
  ShieldCheck,
  ToggleRight,
  AppWindow,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { CookiePreferencesButton } from "@/features/cookies/components/cookie-preferences-button";

// DESIGN.md Section 6, Screen 12B — the At a Glance summary and the seven
// numbered policy sections. All policy wording is the Stitch export's SAMPLE
// content. Section 03's table body was an empty placeholder comment in the
// export; its rows are composed strictly from the export's own category
// wording (At a Glance card + preferences modal) per DESIGN.md Section 12B.

type PolicySectionProps = {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
};

function PolicySection({ id, number, title, children }: PolicySectionProps) {
  return (
    <article id={id} className="scroll-mt-28 max-w-3xl space-y-4">
      <p className="flex items-center gap-3">
        <span className="font-body text-eyebrow uppercase text-champagne-dark">
          Section {number}
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-stone" />
      </p>
      <h2 className="font-heading text-h2 text-ink lg:text-h2-lg">{title}</h2>
      <div className="space-y-4 font-body text-body leading-relaxed text-slate">
        {children}
      </div>
    </article>
  );
}

const glanceItems = [
  {
    icon: Lock,
    iconClassName: "text-success",
    title: "Strictly Necessary",
    body: "Fundamental security tokens, user login status, and automotive reservation checkouts.",
  },
  {
    icon: Gauge,
    iconClassName: "text-info",
    title: "Performance & Speed",
    body: "Aggregated analytics that refine showroom search response time without recording identities.",
  },
  {
    icon: MousePointerClick,
    iconClassName: "text-warning",
    title: "Marketing with Consent",
    body: "Third-party campaign remarketing pixels are dormant until you give explicit affirmative consent.",
  },
  {
    icon: ToggleRight,
    iconClassName: "text-champagne-dark",
    title: "Full Autonomy",
    body: "You retain the right to modify, restrict, or revoke tracking consents at any instant.",
  },
] as const;

const usageItems = [
  {
    icon: Heart,
    title: "Saved Vehicle Shortlists",
    body: "Preserves your favorited Land Cruisers, Mercedes-Benz, or Lexus models while you evaluate choices across visits.",
  },
  {
    icon: CalendarCheck,
    title: "Showroom Visit Scheduling",
    body: "Maintains VIP test drive slots and vehicle inspection reservation forms without losing input validation progress.",
  },
  {
    icon: ShieldCheck,
    title: "Fraud & Anti-Spam Defense",
    body: "Protects our direct vehicle import quote engines from automated bot attacks and malicious request flooding.",
  },
  {
    icon: SearchCheck,
    title: "Search Filter Cache",
    body: "Memorizes mileage ranges, transmission types, and price thresholds during prolonged comparison sessions.",
  },
] as const;

const thirdPartyItems = [
  {
    icon: Cloud,
    title: "Cloudflare Edge Infrastructure",
    body: "Maintains security checks against DDoS attacks, detects malicious web scraping, and caches vehicle high-resolution photography nearest to Kenyan network peering exchanges.",
  },
  {
    icon: LineChart,
    title: "Google Analytics (IP Masking Enabled)",
    body: "Provides aggregated insights regarding vehicular model interest without linking queries to individual identities or residential locations.",
  },
  {
    icon: Megaphone,
    title: "Meta & Partner Ad Platforms",
    body: "Deploys only when Marketing Consent has been manually approved. Allows users to discover newly arrived showroom consignments on social networks.",
  },
] as const;

const browserItems = [
  {
    icon: Globe,
    title: "Google Chrome",
    body: "Navigate to Settings > Privacy & Security > Third-party cookies to block or clear existing domains.",
  },
  {
    icon: Compass,
    title: "Apple Safari",
    body: "Open Preferences > Privacy and enable “Prevent cross-site tracking” or manage website data storage.",
  },
  {
    icon: Shield,
    title: "Mozilla Firefox",
    body: "Select Settings > Privacy & Security and toggle Enhanced Tracking Protection to “Strict”.",
  },
  {
    icon: AppWindow,
    title: "Microsoft Edge",
    body: "Access Settings > Cookies and Site Permissions > Manage and delete cookies to configure rules.",
  },
] as const;

const auditRows = [
  {
    category: "Strictly Necessary",
    purpose: "Fundamental security tokens, user login status, and automotive reservation checkouts.",
    duration: "Permanent requirement",
  },
  {
    category: "Performance & Speed",
    purpose: "Aggregated analytics that refine showroom search response time without recording identities.",
    duration: "6 to 12 months",
  },
  {
    category: "Marketing with Consent",
    purpose: "Third-party campaign remarketing pixels are dormant until you give explicit affirmative consent.",
    duration: "12 months",
  },
] as const;

export function CookiePolicySections() {
  return (
    <div className="flex max-w-3xl flex-col gap-16 lg:col-span-8">
      <section aria-labelledby="glance-heading" className="relative overflow-hidden rounded-md bg-ivory p-6 shadow-sm sm:p-8">
        <span aria-hidden="true" className="absolute top-0 left-0 h-full w-1 bg-champagne-dark" />
        <div className="mb-6 flex items-center gap-3">
          <ClipboardCheck aria-hidden="true" className="size-6 text-champagne-dark" strokeWidth={1.5} />
          <div>
            <span className="block font-body text-eyebrow uppercase text-mist">
              Executive Summary
            </span>
            <h2 id="glance-heading" className="font-heading text-h3 text-ink lg:text-h3-lg">
              At a Glance
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {glanceItems.map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-md bg-white p-4 shadow-sm">
              <item.icon aria-hidden="true" className={`mt-1 size-5 shrink-0 ${item.iconClassName}`} strokeWidth={1.5} />
              <div>
                <h3 className="mb-1 font-body text-body font-semibold text-ink">{item.title}</h3>
                <p className="font-body text-small text-slate">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <PolicySection id="section-01" number="01" title="What Are Cookies">
        <p>
          HTTP cookies are compact alphanumeric data files placed on your
          computer, smartphone, or tablet when you visit our website. These
          small files allow the KHANS TRADING digital platform to identify your
          browser instance across multiple sessions, retain your filter
          configurations when querying luxury inventory, and maintain continuous
          security protocols during high-value vehicle inquiries.
        </p>
        <p>We differentiate between two operational categories:</p>
        <ul className="list-disc space-y-2 pl-6 text-ink">
          <li>
            <strong className="font-semibold text-ink">Session Cookies:</strong>{" "}
            Temporary tokens that exist strictly during your active browsing
            window. Once your browser is closed, these data tokens are
            permanently purged.
          </li>
          <li>
            <strong className="font-semibold text-ink">Persistent Cookies:</strong>{" "}
            Stored on your device&apos;s local drive for a predetermined timeline
            (e.g., 6 to 12 months) to remember selected currency defaults, saved
            vehicle shortlists, and your acknowledged consent preferences.
          </li>
        </ul>
      </PolicySection>

      <PolicySection id="section-02" number="02" title="How We Use Cookies">
        <p>
          KHANS TRADING Ltd does not deploy intrusive tracking or monetize user
          telemetry. Our cookie architecture serves targeted, transparent
          operational functions:
        </p>
        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          {usageItems.map((item) => (
            <div key={item.title} className="space-y-2 rounded-md bg-ivory p-6">
              <h3 className="flex items-center gap-2 font-body text-body font-semibold text-ink">
                <item.icon aria-hidden="true" className="size-5 shrink-0 text-champagne-dark" strokeWidth={1.5} />
                <span>{item.title}</span>
              </h3>
              <p className="font-body text-small text-slate">{item.body}</p>
            </div>
          ))}
        </div>
      </PolicySection>

      <PolicySection id="section-03" number="03" title="Cookie Categories & Audit">
        <div className="overflow-x-auto">
          <table aria-label="Cookie policy categories" className="w-full min-w-md text-left">
          <caption className="sr-only">
            Cookie categories with their purpose and duration
          </caption>
          <thead>
            <tr className="border-b border-stone">
              <th scope="col" className="pb-3 font-body text-caption text-mist uppercase">
                Category
              </th>
              <th scope="col" className="pb-3 font-body text-caption text-mist uppercase">
                Purpose
              </th>
              <th scope="col" className="pb-3 font-body text-caption text-mist uppercase">
                Duration
              </th>
            </tr>
          </thead>
          <tbody>
            {auditRows.map((row) => (
              <tr key={row.category} className="border-b border-stone">
                <td className="py-4 pr-4 align-top font-body text-body font-semibold text-ink">
                  {row.category}
                </td>
                <td className="py-4 pr-4 align-top font-body text-small text-slate">
                  {row.purpose}
                </td>
                <td className="py-4 align-top font-body text-small text-slate">
                  {row.duration}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </PolicySection>

      <PolicySection id="section-04" number="04" title="Third-Party Cookies">
        <p>
          In specific scenarios, KHANS TRADING collaborates with certified
          infrastructure providers who may assign third-party cookies during
          your site interaction:
        </p>
        <div className="flex flex-col gap-3 pt-2">
          {thirdPartyItems.map((item) => (
            <div key={item.title} className="flex items-start gap-4 rounded-md bg-white p-4 shadow-sm">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-stone/30 text-ink">
                <item.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </span>
              <div>
                <h3 className="font-body text-body font-semibold text-ink">{item.title}</h3>
                <p className="font-body text-small text-slate">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </PolicySection>

      <PolicySection id="section-05" number="05" title="Managing Your Preferences">
        <p>
          We believe privacy is an architectural standard, not a concession. You
          possess absolute authority over which non-essential cookies KHANS
          TRADING Ltd is permitted to store on your terminal. You can activate
          or deactivate individual categories at any point.
        </p>
        <div className="flex flex-col items-start justify-between gap-6 rounded-md bg-ivory p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1">
            <h3 className="font-heading text-h3 text-ink lg:text-h3-lg">
              Configure Active Consents
            </h3>
            <p className="font-body text-small text-slate">
              Open your localized preference drawer to toggle analytics and
              partner campaign settings.
            </p>
          </div>
          <CookiePreferencesButton label="Manage Cookie Preferences" />
        </div>
      </PolicySection>

      <PolicySection id="section-06" number="06" title="Browser Controls">
        <p>
          Beyond our website preference center, all major web browsers furnish
          direct settings enabling you to block or erase stored tracking
          cookies. Please note that restricting strictly necessary cookies will
          inhibit vehicle booking flows and login states:
        </p>
        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          {browserItems.map((item) => (
            <div key={item.title} className="space-y-2 rounded-md bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-body text-body font-semibold text-ink">
                <item.icon aria-hidden="true" className="size-5 shrink-0 text-champagne-dark" strokeWidth={1.5} />
                <span>{item.title}</span>
              </h3>
              <p className="font-body text-small text-slate">{item.body}</p>
            </div>
          ))}
        </div>
      </PolicySection>

      <PolicySection id="section-07" number="07" title="Policy Updates & Contact">
        <p>
          We may revise this Cookie Policy periodically to reflect
          technological adjustments, new vehicle showroom service features, or
          revised regulatory frameworks issued by the Office of the Data
          Protection Commissioner (ODPC) of Kenya. Significant revisions will be
          highlighted via notice banners prior to adoption.
        </p>
        <div className="space-y-4 rounded-md bg-ivory p-6">
          <h3 className="font-heading text-h3 text-ink lg:text-h3-lg">
            Data Protection Officer (DPO)
          </h3>
          <dl className="grid grid-cols-1 gap-4 font-body text-small sm:grid-cols-3">
            <div>
              <dt className="mb-1 block font-body text-caption text-mist uppercase">
                Corporate Entity
              </dt>
              <dd className="font-semibold text-ink">{siteConfig.name}</dd>
            </div>
            <div>
              <dt className="mb-1 block font-body text-caption text-mist uppercase">
                Email Legal Inquiries
              </dt>
              <dd>
                <a href={siteConfig.links.email} className="font-medium text-ink transition-colors hover:text-champagne-dark">
                  {siteConfig.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="mb-1 block font-body text-caption text-mist uppercase">
                Direct Telephone
              </dt>
              <dd>
                <a href={siteConfig.links.phone} className="font-medium text-ink transition-colors hover:text-champagne-dark">
                  {siteConfig.phone}
                </a>
              </dd>
            </div>
          </dl>
          <div>
            <span className="mb-1 block font-body text-caption text-mist uppercase">
              Physical Headquarters &amp; Showroom
            </span>
            <span className="font-medium text-slate">{siteConfig.address}</span>
          </div>
        </div>
      </PolicySection>
    </div>
  );
}
