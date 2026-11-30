import { Car, Heart } from "lucide-react";
import { SavedEmptyCta } from "@/features/saved-vehicles/components/saved-empty-cta";

// DESIGN.md Section 4 empty state (line icon, one sentence, one action) for an
// empty saved shortlist.
export function SavedEmptyState() {
  return (
    <div className="flex w-full max-w-xl flex-col items-center rounded-md border border-stone bg-white p-12 text-center shadow-md md:p-16">
      <div className="relative mb-6 flex size-16 items-center justify-center rounded-full border border-champagne/30 bg-champagne-tint/60 text-champagne-dark shadow-sm">
        <Heart aria-hidden="true" className="size-6 text-champagne-dark" strokeWidth={1.5} />
        <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border border-stone bg-white text-ink shadow-sm">
          <Car aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        </span>
      </div>
      <h2 className="mb-3 font-heading text-h3 text-ink lg:text-h3-lg">
        You haven&apos;t saved any vehicles yet
      </h2>
      <p className="mb-8 max-w-md font-body text-body-l leading-relaxed text-slate">
        Tap the heart icon on any vehicle card in our showroom to save and
        compare models side-by-side as you browse.
      </p>
      <SavedEmptyCta />
    </div>
  );
}
