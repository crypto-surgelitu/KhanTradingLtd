import type { Metadata } from "next";
import {
  MessageCircle,
} from "lucide-react";
import { TrackForm } from "@/features/tracking/components/track-form";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Track Your Purchase",
  description:
    "Enter your purchase reference and registered phone number. Purchase lookup is not yet available.",
};

// DESIGN.md Screen 6A — Track Your Purchase: Lookup. Server Component (the
// <main> landmark comes from the (public) layout); the two-step lookup lives
// in the single client leaf TrackForm. Contact values come from siteConfig.

export default function TrackPurchasePage() {
  return (
    <>
      <section className="border-b border-graphite bg-ink py-14 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-2 px-4 sm:px-6 lg:px-8">
          <span className="font-body text-eyebrow uppercase text-champagne">
            Client Concierge &amp; Operations
          </span>
          <h1 className="font-heading text-h1 text-white lg:text-h1-lg">
            Track your purchase
          </h1>
          <p className="max-w-3xl pt-1 font-body text-body-l text-mist lg:text-body-l-lg">
            Purchase tracking is not connected yet. The details entered below
            will not be sent or checked.
          </p>
        </div>
      </section>

      <section className="bg-ivory py-14 sm:py-18 lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 sm:px-6 lg:px-8">
          <TrackForm />

          <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-2 rounded-md border border-stone bg-white px-6 py-6 text-center">
            <p className="flex items-center gap-2 font-body text-small text-ink">
              <MessageCircle aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
              Need help? Contact our concierge.
            </p>
            <a
              href={siteConfig.links.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="font-body text-small font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
            >
              Chat with Concierge
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
