import { CheckCircle2, ChevronDown } from "lucide-react";
import type { FaqItem } from "@/features/faq/components/faq-mocks";

// DESIGN.md Section 6, Screen 10 — FAQ accordion list. Zero-JS semantic
// <details>/<summary> toggles (AGENTS.md Section 7 accessible pattern); the
// first item of each group opens by default like the export's expanded rows.

type FaqAccordionProps = {
  items: readonly FaqItem[];
};

export function FaqAccordion({ items }: FaqAccordionProps) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, index) => (
        <details
          key={item.question}
          className="group rounded-md border border-stone bg-white transition-all duration-200 ease-design hover:border-ink/12 open:border-ink/12 open:shadow-sm"
          open={index === 0}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-6">
            <h3 className="font-heading text-h3 text-ink lg:text-h3-lg">
              {item.question}
            </h3>
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone/40"
            >
              <ChevronDown
                aria-hidden="true"
                className="accordion-chevron size-5 text-ink"
                strokeWidth={1.5}
              />
            </span>
          </summary>
          <div className="px-5 pb-5 sm:px-8 sm:pb-8">
            <p className="font-body text-body leading-relaxed text-slate">
              {item.answer}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-champagne-tint px-3.5 py-1.5 font-body text-caption text-champagne-dark">
              <CheckCircle2 aria-hidden="true" className="size-4" strokeWidth={1.5} />
              <span>{item.note}</span>
            </p>
          </div>
        </details>
      ))}
    </div>
  );
}
