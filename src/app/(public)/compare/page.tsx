import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ShieldCheck } from "lucide-react";
import { CompareBoard } from "@/features/compare/components/compare-board";
import { CompareCountChip } from "@/features/compare/components/compare-count-chip";
import { getSavedVehicles } from "@/features/vehicles/queries";

export const metadata: Metadata = {
  title: "Compare Vehicles",
  description:
    "Evaluate technical specifications, trim equipment, and performance side-by-side to find the ideal match for your driving requirements.",
};

// DESIGN.md Section 6, Screen 8 — Compare Vehicles. Server Component (the
// <main> landmark comes from the (public) layout). The comparison selection is
// frontend-only localStorage (Phase C1 contract), so the matrix is rendered by
// the client CompareBoard leaf, which resolves the selected ids through the
// compare server action over the existing vehicle queries (Phase C2). The
// export's SAMPLE vehicles, spec values and "Recommended Suggestions" are not
// reproduced — only real data renders (docs/TASKS.md).
export default async function ComparePage() {
  const saved = await getSavedVehicles();

  return (
    <div className="w-full">
      <section aria-labelledby="compare-heading" className="pt-12 pb-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-small text-slate">
            <Link href="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true" className="text-mist">/</span>
            <Link href="/vehicles" className="transition-colors hover:text-ink">
              Vehicles
            </Link>
            <span aria-hidden="true" className="text-mist">/</span>
            <span className="font-medium text-ink">Vehicle Comparison</span>
          </nav>

          <div className="flex flex-col gap-6 pb-2 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <span className="mb-2 block font-body text-eyebrow font-semibold tracking-widest text-champagne-dark uppercase">
                Comparison Matrix
              </span>
              <h1 id="compare-heading" className="font-heading text-h1 text-ink lg:text-h1-lg">
                Compare Vehicles
              </h1>
              <p className="mt-2 max-w-2xl font-body text-body-l text-slate lg:text-body-l-lg">
                Evaluate technical specifications, trim equipment, and
                performance side-by-side to find the ideal match for your driving
                requirements.
              </p>
            </div>
            <CompareCountChip />
          </div>
        </div>
      </section>

      <CompareBoard savedCount={saved.length} />

      <section aria-labelledby="verification-heading" className="border-t border-stone bg-white py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="max-w-3xl">
            <h2 id="verification-heading" className="mb-1 font-heading text-body-l font-medium text-ink">
              Khans Trading Verification Standards
            </h2>
            <p className="font-body text-small text-slate">
              Every vehicle compared above is physical inventory available for
              inspection at our showroom. All duty documentation, logbooks, and
              auction inspection certificates (JEVIC / QISJ) are verified prior
              to retail listing. [KRA clearance verified] on all stock units.
            </p>
          </div>
          <ul className="flex shrink-0 flex-wrap items-center gap-4">
            <li className="flex items-center gap-2 font-body text-small font-medium text-ink">
              <ShieldCheck aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
              <span>100% Genuine Odometer</span>
            </li>
            <li className="flex items-center gap-2 font-body text-small font-medium text-ink">
              <FileText aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
              <span>Duty Paid Guaranteed</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
