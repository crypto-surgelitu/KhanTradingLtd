import { BadgeCheck, Handshake, ShieldCheck } from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";

const statements = [
  {
    icon: BadgeCheck,
    title: "Verified provenance",
    description:
      "Every vehicle undergoes thorough mechanical inspection and documentation verification before reaching our showroom.",
  },
  {
    icon: Handshake,
    title: "Calm, honest dealing",
    description:
      "No pressure tactics or hidden fees. We provide clear pricing and straightforward guidance from first enquiry to handover.",
  },
  {
    icon: ShieldCheck,
    title: "End-to-end support",
    description:
      "From NTSA logbook transfers to bank financing introductions and trade-in valuations, we handle the details.",
  },
];

// DESIGN.md Screen 1 section 10: three columns of short statements,
// no statistics or invented numbers.
export function WhyChooseUs() {
  return (
    <section className="bg-ivory py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Our Standard"
          title="Why choose KHANS TRADING Ltd"
        />
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {statements.map((statement) => (
            <li key={statement.title} className="group flex">
              <article
                data-reveal
                className="flex flex-1 flex-col gap-4 rounded-md border border-stone bg-white/90 p-6 shadow-md backdrop-blur transition-all duration-300 ease-design group-hover:-translate-y-1 group-hover:border-champagne/30 group-hover:shadow-lg motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 lg:p-8"
              >
                <div className="flex size-12 items-center justify-center rounded-sm bg-champagne-tint/60 text-champagne">
                  <statement.icon
                    aria-hidden="true"
                    className="size-6 text-champagne"
                    strokeWidth={1.5}
                  />
                </div>
                <h3 className="font-heading text-h3 text-ink lg:text-h3-lg">
                  {statement.title}
                </h3>
                <p className="font-body text-body leading-relaxed text-slate">
                  {statement.description}
                </p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
