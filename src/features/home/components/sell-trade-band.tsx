import Link from "next/link";
import { ArrowLeftRight, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// DESIGN.md Screen 1 section 8: Part Exchange & Direct Purchase section with
// two visually distinct cards (bg-ink text-white and bg-white border-stone/10),
// gap-8 spacing, py-16 vertical padding, hover scale + shadow, and
// ScrollRevealObserver entrance animations.
export function SellTradeBand() {
  return (
    <section className="bg-graphite py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <article
            data-reveal
            className="group flex flex-col justify-between gap-6 rounded-md border border-white/10 bg-ink p-8 text-white transition-all duration-300 ease-design hover:scale-103 hover:border-champagne/30 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:scale-100"
          >
            <div>
              <div className="mb-4 inline-flex size-11 items-center justify-center rounded-sm bg-graphite text-champagne">
                <ArrowLeftRight
                  aria-hidden="true"
                  className="size-5 text-champagne"
                  strokeWidth={1.5}
                />
              </div>
              <p className="mb-3 font-body text-eyebrow uppercase text-champagne">
                Part Exchange &amp; Direct Purchase
              </p>
              <h2 className="font-heading text-h2 text-white lg:text-h2-lg">
                Sell or trade in your vehicle.
              </h2>
              <p className="mt-4 font-body text-body-l text-mist lg:text-body-l-lg">
                Receive a fair, transparent valuation based on current Kenyan
                market conditions with zero obligation.
              </p>
            </div>
            <div>
              <Link
                href="/sell-or-trade"
                className={buttonVariants({ variant: "accent" })}
              >
                Get a valuation
              </Link>
            </div>
          </article>

          <article
            data-reveal
            className="group flex flex-col justify-between gap-6 rounded-md border border-stone/10 bg-white p-8 text-ink transition-all duration-300 ease-design hover:scale-103 hover:border-champagne/30 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:scale-100"
          >
            <div>
              <div className="mb-4 inline-flex size-11 items-center justify-center rounded-sm bg-champagne-tint text-champagne-dark">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-5 text-champagne-dark"
                  strokeWidth={1.5}
                />
              </div>
              <p className="mb-3 font-body text-eyebrow uppercase text-champagne-dark">
                Seamless Upgrade
              </p>
              <h3 className="font-heading text-h2 text-ink lg:text-h2-lg">
                Apply your trade-in toward any stock vehicle.
              </h3>
              <p className="mt-4 font-body text-body-l text-slate lg:text-body-l-lg">
                Use your current vehicle’s equity directly as a deposit on your
                next showroom purchase with same-day logbook processing.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/vehicles"
                className={buttonVariants({ variant: "primary" })}
              >
                Browse inventory
              </Link>
              <Link
                href="/request-vehicle"
                className={buttonVariants({ variant: "secondary" })}
              >
                Request a vehicle
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
