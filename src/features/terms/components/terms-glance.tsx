import { BadgeCheck, Banknote, Landmark, ShieldCheck, Timer } from "lucide-react";

// DESIGN.md Section 6, Screen 12B — the export's "Terms at a Glance" executive
// summary card. All wording is the Stitch export's SAMPLE template text
// (DESIGN.md 12B note: subject to qualified legal review before launch).

const glanceItems = [
  {
    icon: Banknote,
    title: "Transparent Pricing:",
    body: "All listed showroom and inventory prices are denominated strictly in Kenya Shillings (KSh). Prices are subject to in-person verification and exclude statutory NTSA transfer fees and county parking levies unless expressly billed on the final proforma.",
  },
  {
    icon: Timer,
    title: "Refundable Reservation:",
    body: "A standard commitment deposit of KSh 100,000 temporarily reserves any unscheduled vehicle for five (5) full business days. Deposits remain 100% refundable via bank RTGS within 24 hours if the vehicle fails physical or mechanical inspection.",
  },
  {
    icon: Landmark,
    title: "Institutional Settlement:",
    body: "Official consideration is acceptable solely through designated corporate RTGS wire transfers, recognized Tier-1 bank cashier’s cheques, or approved asset finance undertakings. KHANS TRADING Ltd never accepts personal cash remittances or transfers to individual staff accounts.",
  },
  {
    icon: BadgeCheck,
    title: "Provenance & Logbook Conveyance:",
    body: "Every retail vehicle transfers with pre-authenticated international mileage certifications (JEVIC / QISJ / Bureau Veritas) and an instantaneous digital conveyance initiated directly via the NTSA TIMS / eCitizen portal.",
  },
] as const;

export function TermsGlance() {
  return (
    <section
      aria-labelledby="glance-heading"
      className="rounded-md border border-stone border-l-4 border-l-champagne bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck
            aria-hidden="true"
            className="size-6 text-champagne"
            strokeWidth={1.5}
          />
          <h2
            id="glance-heading"
            className="font-heading text-h3 font-medium text-ink lg:text-h3-lg"
          >
            Terms at a Glance
          </h2>
        </div>
        <span className="rounded-full border border-stone bg-ivory px-3 py-1 font-body text-caption text-slate">
          Executive Summary
        </span>
      </div>
      <p className="mb-6 font-body text-body text-slate">
        KHANS TRADING Ltd conducts motor vehicle dealership, consignment, and
        import procurement under strict transparency principles. Below is an
        executive overview of our binding sales protocol:
      </p>
      <ul className="space-y-3 font-body text-small text-slate">
        {glanceItems.map((item) => (
          <li key={item.title} className="flex items-start gap-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-champagne-tint">
              <item.icon
                aria-hidden="true"
                className="size-3.5 text-champagne-dark"
                strokeWidth={1.5}
              />
            </span>
            <p>
              <strong className="font-semibold text-ink">{item.title}</strong>{" "}
              {item.body}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
