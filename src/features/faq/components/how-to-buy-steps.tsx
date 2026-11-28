import { BadgeCheck, CalendarDays, Car, KeyRound, Wallet } from "lucide-react";

// DESIGN.md Section 6, Screen 10 — the export's "How Buying Works at Khans"
// four-step band. SAMPLE copy from the Stitch export; the #how-to-buy anchor is
// linked from the site footer's "How to Buy" quick link.

const steps = [
  {
    number: "01",
    icon: Car,
    title: "Browse & Select",
    body: "Explore our verified Nairobi showroom stock or inspect incoming shipments with authentic auction sheets, deregistration documents, and verified mileage records.",
    note: "100% genuine odometers",
  },
  {
    number: "02",
    icon: CalendarDays,
    title: "Enquire & Test Drive",
    body: "Book a personalized 30-minute private showroom viewing or accompanied test drive. Request comprehensive 160-point mechanical inspection dossiers from our technicians.",
    note: "Dedicated sales advisor",
  },
  {
    number: "03",
    icon: Wallet,
    title: "Reserve & Settlement",
    body: "Secure the vehicle with a refundable reservation deposit. Settle balance via direct RTGS bank transfer, approved asset finance from premier lenders, or trade-in credit.",
    note: "5-day refundable hold",
  },
  {
    number: "04",
    icon: KeyRound,
    title: "Ownership & Handover",
    body: "Immediate logbook transfer initiation on NTSA TIMS / eCitizen, complimentary showroom valeting, and official key handover ceremony at our Nairobi showroom.",
    note: "Clean NTSA TIMS title",
  },
] as const;

export function HowToBuySteps() {
  return (
    <section
      id="how-to-buy"
      aria-labelledby="how-to-buy-heading"
      className="bg-stone/30 py-14 sm:py-18 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-2 block font-body text-eyebrow uppercase text-champagne-dark">
              Transparent Vehicle Ownership
            </span>
            <h2
              id="how-to-buy-heading"
              className="font-heading text-h2 text-ink lg:text-h2-lg"
            >
              How Buying Works at Khans
            </h2>
          </div>
          <p className="max-w-md font-body text-body text-slate">
            Four straightforward steps from finding your vehicle to driving
            away with full legal registration and complete verification.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li
              key={step.number}
              className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8"
            >
              <div>
                <div className="mb-8 flex items-center justify-between">
                  <span className="font-heading text-h3 font-semibold text-champagne-dark lg:text-h3-lg">
                    {step.number}
                  </span>
                  <span className="flex size-12 items-center justify-center rounded-sm bg-champagne-tint text-champagne-dark">
                    <step.icon aria-hidden="true" className="size-6" strokeWidth={1.5} />
                  </span>
                </div>
                <h3 className="mb-3 font-heading text-h3 text-ink lg:text-h3-lg">
                  {step.title}
                </h3>
                <p className="font-body text-small text-slate">{step.body}</p>
              </div>
              <p className="mt-8 inline-flex items-center gap-1.5 pt-4 font-body text-caption text-champagne-dark">
                <BadgeCheck aria-hidden="true" className="size-4" strokeWidth={1.5} />
                <span>{step.note}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
