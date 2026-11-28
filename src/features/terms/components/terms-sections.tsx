import type { ReactNode } from "react";
import {
  Check,
  CheckCircle2,
  Info,
  MessageCircle,
  Phone,
  RefreshCw,
  Timer,
  XCircle,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { TermsGlance } from "@/features/terms/components/terms-glance";

// DESIGN.md Section 6, Screen 12B — the export's "Terms at a Glance" summary
// (TermsGlance) and its nine numbered articles. Every legal sentence is the
// Stitch export's SAMPLE template text verbatim (DESIGN.md 12B note: have it
// reviewed by a qualified legal professional before launch). Only the
// [EMAIL]/[PHONE]/[ADDRESS]/[Opening Hours] placeholders are substituted from
// siteConfig. Heading levels follow the export: <article> per numbered
// article (h2), sub-sections as h3.

type TermsArticleProps = {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
};

function TermsArticle({ id, number, title, children }: TermsArticleProps) {
  return (
    <article id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-28 space-y-4">
      <div className="flex items-baseline gap-3 border-b border-stone pb-2">
        <span
          aria-hidden="true"
          className="font-heading text-h3 font-medium text-champagne-dark lg:text-h3-lg"
        >
          {number}
        </span>
        <h2
          id={`${id}-heading`}
          className="font-heading text-h3 font-medium text-ink lg:text-h3-lg"
        >
          {title}
        </h2>
      </div>
      <div className="space-y-3 font-body text-body leading-relaxed text-slate">
        {children}
      </div>
    </article>
  );
}

function LeadParagraph({ lead, body }: { lead: string; body: string }) {
  return (
    <p>
      <strong className="font-semibold text-ink">{lead}</strong> {body}
    </p>
  );
}

const section01Leads = [
  {
    lead: "Intellectual Property & Archival Integrity:",
    body: "All visual photography, vehicle 360-degree imagery, technical assessment cards, vehicle description copy, and brand iconography hosted on this platform represent proprietary commercial property of KHANS TRADING Ltd. Scraping, indexing via automated bots without express robots.txt permission, reproducing media for competing motor trade platforms, or re-publishing vehicle documentation without explicit prior written authorization is strictly prohibited.",
  },
  {
    lead: "Account Credentials:",
    body: "If you establish a secured client portal or vehicle watch profile, you maintain sole responsibility for safeguarding your authentication credentials and any actions executed under your profile.",
  },
] as const;

const section02Bullets = [
  {
    lead: "Subject to Prior Sale:",
    body: "Listings represent physical or incoming pipeline stock available at time of update. Physical units remain available on the showroom floor until an authorized holding deposit is recorded.",
  },
  {
    lead: "Clerical Errors:",
    body: "In the rare occurrence of an incorrect typographic listing (e.g. inverted figures or inadvertent spec omissions), KHANS TRADING Ltd reserves the right to correct the inventory card prior to the execution of a countersigned Vehicle Purchase Agreement.",
  },
] as const;

const section05Bullets = [
  {
    lead: "Driver Licensing Mandatory:",
    body: "Clients wishing to pilot a vehicle during an evaluation must present an original, unexpired Kenya Driving Licence (or recognized international driving permit) to the showroom concierge prior to key release.",
  },
  {
    lead: "Accompanied Protocol:",
    body: "Every road evaluation must be accompanied by an authorized KHANS TRADING product specialist along pre-mapped arterial test routes in Nairobi.",
  },
  {
    lead: "Indemnity & Compliance:",
    body: "Drivers must observe the Traffic Act (Cap. 403, Laws of Kenya) throughout the drive. Any civil fines, speeding infractions, or intentional negligent conduct during the trial drive are the sole legal responsibility of the driver.",
  },
] as const;

const section07Bullets = [
  "Motor vehicles are conveyed according to their examined condition and statutory fit-for-purpose provisions governed by the Consumer Protection Act (No. 46 of 2012, Laws of Kenya).",
  "KHANS TRADING Ltd disclaims liability for indirect, incidental, punitive, or consequential commercial damages, including lost charter revenue, alternative car hire expenses, or business interruptions arising post-handover.",
  "Wear-and-tear consumables—including brake friction linings, auxiliary 12V batteries, suspension bushings, wiper blades, and tyres—fall outside post-sale mechanical guarantee scope following formal vehicle delivery acceptance.",
] as const;

const section08Bullets = [
  {
    lead: "Amicable Executive Review:",
    body: "The parties shall first submit the matter in writing to the Managing Director and Legal Counsel of KHANS TRADING Ltd for good-faith negotiation within fourteen (14) calendar days.",
  },
  {
    lead: "Alternative Mediation:",
    body: "If unresolved, the parties may jointly submit to mediation administered under the Nairobi Centre for International Arbitration (NCIA) rules.",
  },
  {
    lead: "Exclusive Jurisdiction:",
    body: "Any formal legal proceedings shall be subject to the competent territorial jurisdiction of the Courts of Kenya situated in Nairobi.",
  },
] as const;

export function TermsSections() {
  return (
    <div className="flex max-w-3xl flex-col gap-12 lg:col-span-8">
      <TermsGlance />

      <TermsArticle id="section-01" number="01" title="Using This Website">
        <p>
          Welcome to the digital portal of KHANS TRADING Ltd (
          <span className="font-body font-semibold text-ink">
            khanstrading.co.ke
          </span>
          ). By accessing, browsing, interacting with vehicle spec sheets, or
          initiating an inventory reservation, you affirm that you have attained
          at least eighteen (18) years of legal age and possess full legal
          capacity to enter into binding bilateral commercial contracts under
          the Law of Contract Act (Cap. 23, Laws of Kenya).
        </p>
        {section01Leads.map((item) => (
          <LeadParagraph key={item.lead} lead={item.lead} body={item.body} />
        ))}
      </TermsArticle>

      <TermsArticle
        id="section-02"
        number="02"
        title="Vehicle Listings & Pricing Accuracy"
      >
        <p>
          KHANS TRADING Ltd exercises meticulous care to verify vehicle
          specifications, displacement, chassis codes, factory trim options, and
          physical odometer readings before listing. Nonetheless, the automotive
          retail market entails dynamic stock turnover and continuous physical
          intake.
        </p>
        <h3 className="flex items-center gap-1.5 font-body text-body font-semibold text-ink">
          <Info
            aria-hidden="true"
            className="size-4 shrink-0 text-warning"
            strokeWidth={1.5}
          />
          Listing &amp; Availability Conditions:
        </h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="font-semibold text-ink">
              {section02Bullets[0].lead}
            </strong>{" "}
            {section02Bullets[0].body}
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Price Inclusions &amp; Exclusions:
            </strong>{" "}
            Stated prices represent the vehicle purchase price inclusive of
            import duty and port clearance unless expressly tagged as{" "}
            <em>
              &quot;[Duty Unpaid / Transit Bond]&quot;
            </em>
            . Stated prices exclude statutory third-party registration transfer
            duties, mandatory insurance coverage, and vehicle tracking
            installation unless explicitly documented in a formal proforma.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              {section02Bullets[1].lead}
            </strong>{" "}
            {section02Bullets[1].body}
          </li>
        </ul>
        <p>
          Units displayed as &quot;Ask for Price&quot; or &quot;Incoming
          Consignment&quot; reflect vehicles undergoing customs valuation,
          transit handling, or pre-auction inspection. Indicative quotations
          provided by showroom executives are valid for fourteen (14) calendar
          days from issuance.
        </p>
      </TermsArticle>

      <TermsArticle
        id="section-03"
        number="03"
        title="Reservations & Holding Deposits"
      >
        <p>
          To secure exclusive viewing priority on any high-demand executive
          sedan, crossover, or heavy commercial vehicle, clients may place a
          formal reservation under the following protective covenants:
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-sm border border-stone bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <Timer
                aria-hidden="true"
                className="size-5 shrink-0 text-champagne"
                strokeWidth={1.5}
              />
              <h3 className="font-heading text-body font-semibold text-ink">
                5-Day Holding Window
              </h3>
            </div>
            <p className="font-body text-small text-slate">
              A standard deposit of{" "}
              <strong className="font-semibold text-ink">KSh 100,000</strong>{" "}
              removes the chosen vehicle from general public offering for five
              (5) consecutive business days, allowing unhindered scheduling of
              mechanical evaluations and financing documentation.
            </p>
          </div>
          <div className="rounded-sm border border-stone bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <RefreshCw
                aria-hidden="true"
                className="size-5 shrink-0 text-success"
                strokeWidth={1.5}
              />
              <h3 className="font-heading text-body font-semibold text-ink">
                100% Refund Guarantee
              </h3>
            </div>
            <p className="font-body text-small text-slate">
              Should the physical condition fail to match our published
              technical assessment upon physical inspection, the reservation fee
              is credited back in full via RTGS bank reversal within 24
              operational hours.
            </p>
          </div>
        </div>
        <LeadParagraph
          lead="Deposit Release & Forfeiture:"
          body="If the prospective purchaser fails to inspect, provide financier confirmation, or conclude contractual arrangements within the stipulated five-day window without submitting an official written extension request to the Showroom Desk, KHANS TRADING Ltd reserves the unilateral right to release the hold and relist the vehicle for general acquisition."
        />
      </TermsArticle>

      <TermsArticle
        id="section-04"
        number="04"
        title="Payments, Settlement & Asset Finance"
      >
        <p>
          All financial disbursements and balance settlements must rigorously
          adhere to the Anti-Money Laundering and Combating the Financing of
          Terrorism standards mandated under the Proceeds of Crime and
          Anti-Money Laundering Act (POCAMLA) and Central Bank of Kenya
          prudential directives.
        </p>
        <ul className="space-y-3 font-body text-small text-slate">
          <li className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-ink"
              strokeWidth={1.5}
            />
            <p>
              <strong className="font-semibold text-ink">
                Approved Payment Channels:
              </strong>{" "}
              Balance settlements must be executed via direct Real-Time Gross
              Settlement (RTGS) or Electronic Funds Transfer (EFT) directly to
              our official corporate account bearing the legal corporate entity
              name <em>KHANS TRADING LTD</em>, or via verified Banker’s Draft
              delivered to our executive cashier.
            </p>
          </li>
          <li className="flex items-start gap-3">
            <XCircle
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-danger"
              strokeWidth={1.5}
            />
            <p>
              <strong className="font-semibold text-ink">
                Strict No-Cash / Third-Party Repayment Policy:
              </strong>{" "}
              Showroom sales executives, yard managers, and delivery agents are
              strictly barred from accepting physical cash, personal mobile
              money transfers to personal numbers, or unauthorized third-party
              vouchers. KHANS TRADING Ltd accepts zero liability for funds
              disbursed outside official corporate bank mandates.
            </p>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-ink"
              strokeWidth={1.5}
            />
            <p>
              <strong className="font-semibold text-ink">
                Asset Financing &amp; Sacco Undertakings:
              </strong>{" "}
              We collaborate with all authorized commercial banks, tier-1
              microfinance institutions, and registered SACCOs. Vehicles
              financed through third-party institutions will be released
              exclusively upon delivery of an irrevocable Letter of Undertaking
              (LOU) authenticated by the financier’s legal or asset finance
              department.
            </p>
          </li>
        </ul>
        <p>
          Official ETR (Electronic Tax Register) invoices generated under Kenya
          Revenue Authority TIMS/eTIMS guidelines are provided for every
          completed transaction.
        </p>
      </TermsArticle>

      <TermsArticle
        id="section-05"
        number="05"
        title="Viewings & Accompanied Test Drives"
      >
        <p>
          We invite prospective purchasers to thoroughly examine vehicles in our
          climate-managed showroom bays. Dynamic road assessments are
          facilitated under structured safety guidelines to protect all parties:
        </p>
        <ul className="list-disc space-y-2.5 pl-5 font-body text-small text-slate">
          {section05Bullets.map((item) => (
            <li key={item.lead}>
              <strong className="font-semibold text-ink">{item.lead}</strong>{" "}
              {item.body}
            </li>
          ))}
        </ul>
      </TermsArticle>

      <TermsArticle
        id="section-06"
        number="06"
        title="Vehicle Inspection, Condition & Logbooks"
      >
        <p>
          Every imported and verified trade-in motor vehicle in our showroom
          portfolio undergoes rigorous dual-tier vetting prior to retail
          display:
        </p>
        <div className="rounded-sm border border-stone bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-body font-medium text-ink">
              Pre-Delivery Quality Assurance
            </h3>
            <span className="rounded-sm bg-success/10 px-2 py-0.5 font-body text-caption font-medium text-success">
              160-Point Certified
            </span>
          </div>
          <p className="font-body text-small text-slate">
            Vehicles pass a thorough technical benchmark covering structural
            frame integrity, OBD-II onboard diagnostic telemetry, suspension
            wear, hybrid/EV traction battery health, and mechanical transmission
            performance.
          </p>
          <ul className="mt-2 flex flex-wrap gap-4 border-t border-stone pt-2 font-body text-caption text-slate">
            <li className="flex items-center gap-1">
              <Check
                aria-hidden="true"
                className="size-4 shrink-0 text-champagne"
                strokeWidth={1.5}
              />
              JEVIC / QISJ Verified
            </li>
            <li className="flex items-center gap-1">
              <Check
                aria-hidden="true"
                className="size-4 shrink-0 text-champagne"
                strokeWidth={1.5}
              />
              KRA Import Tax Cleared
            </li>
            <li className="flex items-center gap-1">
              <Check
                aria-hidden="true"
                className="size-4 shrink-0 text-champagne"
                strokeWidth={1.5}
              />
              KEBS Standard KS 1515 Compliant
            </li>
          </ul>
        </div>
        <LeadParagraph
          lead="Independent Technical Appraisal:"
          body="We unreservedly encourage prospective buyers to dispatch independent automotive engineers, AA of Kenya certified assessors, or certified brand dealership technicians to inspect any vehicle in our custody prior to final settlement."
        />
        <LeadParagraph
          lead="NTSA TIMS / eCitizen Conveyance:"
          body="Ownership transfer is initiated digitally through the National Transport and Safety Authority (NTSA) portal. KHANS TRADING Ltd facilitates immediate vendor acceptance upon full balance clearance. The physical original Logbook is released directly to the buyer or dispatched securely to the financing bank where applicable."
        />
      </TermsArticle>

      <TermsArticle
        id="section-07"
        number="07"
        title="Limitation of Liability & Warranties"
      >
        <p>
          Except as expressly articulated in a distinct signed KHANS Certified
          Mechanical Warranty or mandatory manufacturer warranties passed
          directly to the purchaser:
        </p>
        <ul className="list-disc space-y-2 pl-5 font-body text-small text-slate">
          {section07Bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      </TermsArticle>

      <TermsArticle
        id="section-08"
        number="08"
        title="Governing Law & Dispute Resolution"
      >
        <p>
          These Terms of Service, together with any ancillary Purchase
          Agreements, Order Confirmations, or Consignment Mandates, are
          constructed, governed, and interpreted exclusively under the
          substantive statutory laws of the Republic of Kenya.
        </p>
        <h3 className="font-heading text-body font-semibold text-ink">
          Bilateral Resolution Protocol
        </h3>
        <p>In the event of any operational disagreement or contractual dispute:</p>
        <ul className="list-disc space-y-2 pl-5 font-body text-small text-slate">
          {section08Bullets.map((item) => (
            <li key={item.lead}>
              <strong className="font-semibold text-ink">{item.lead}</strong>{" "}
              {item.body}
            </li>
          ))}
        </ul>
      </TermsArticle>

      <TermsArticle
        id="section-09"
        number="09"
        title="Contact Information & Showroom Desk"
      >
        <p>
          Formal notices, legal process, or compliance documentation regarding
          these Terms of Service may be addressed to our primary corporate
          domicile:
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-sm border border-stone bg-white p-4">
            <p className="mb-2 font-body text-eyebrow uppercase text-champagne-dark">
              Physical Domicile
            </p>
            <div className="space-y-1 font-body text-small">
              <p className="font-semibold text-ink">{siteConfig.name}</p>
              <p className="text-slate">{siteConfig.address}</p>
              <p className="text-slate">Nairobi, Kenya</p>
            </div>
          </div>
          <div className="rounded-sm border border-stone bg-white p-4">
            <p className="mb-2 font-body text-eyebrow uppercase text-champagne-dark">
              Commercial Registration
            </p>
            <div className="space-y-1 font-body text-small text-slate">
              <p>
                <strong className="font-semibold text-ink">Email:</strong>{" "}
                <a
                  href={siteConfig.links.email}
                  className="transition-colors hover:text-champagne-dark"
                >
                  {siteConfig.email}
                </a>
              </p>
              <p>
                <strong className="font-semibold text-ink">Phone:</strong>{" "}
                <a
                  href={siteConfig.links.phone}
                  className="transition-colors hover:text-champagne-dark"
                >
                  {siteConfig.phone}
                </a>
              </p>
              <p>
                <strong className="font-semibold text-ink">Hours:</strong>{" "}
                {siteConfig.openingHours}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-8 rounded-md bg-graphite p-6 text-white sm:p-8">
          <p className="mb-2 font-body text-eyebrow uppercase text-champagne">
            Direct Contract Assistance
          </p>
          <h3 className="mb-3 font-heading text-h3 font-medium text-white lg:text-h3-lg">
            Questions regarding our terms or reservation policy?
          </h3>
          <p className="mb-6 max-w-xl font-body text-small leading-relaxed text-stone">
            Our legal and customer relation officers are available to walk
            through our vehicle purchase contracts, escrow arrangements, and
            commercial finance steps.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={siteConfig.links.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-champagne px-6 font-body text-button text-ink transition-colors hover:bg-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
            >
              <MessageCircle
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.5}
              />
              WhatsApp Legal Desk
            </a>
            <a
              href={siteConfig.links.phone}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-stone px-6 font-body text-button text-white transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
            >
              <Phone aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Call Showroom
            </a>
          </div>
        </div>
      </TermsArticle>
    </div>
  );
}
