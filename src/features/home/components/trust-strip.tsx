import { ClipboardCheck, FileText, HandCoins, Tag } from "lucide-react";

const trustItems = [
  { icon: ClipboardCheck, label: "Inspected vehicles" },
  { icon: Tag, label: "Transparent pricing" },
  { icon: FileText, label: "Documentation support" },
  { icon: HandCoins, label: "Finance and trade-in help" },
];

// DESIGN.md Screen 1 section 2: four small items with icons and generic,
// number-free claims.
export function TrustStrip() {
  return (
    <section aria-label="Why buy from KHANS TRADING Ltd" className="border-b border-stone bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {trustItems.map((item) => (
            <li
              key={item.label}
              data-reveal
              className="flex items-center gap-4 rounded-md border border-stone bg-ivory/90 p-4 shadow-sm backdrop-blur transition-all duration-300 ease-design hover:border-champagne/40 hover:shadow-md"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-champagne-tint/60">
                <item.icon
                  aria-hidden="true"
                  className="size-6 shrink-0 text-champagne"
                  strokeWidth={1.5}
                />
              </div>
              <span className="font-body text-body font-medium text-ink">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
