"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  Lock,
  MessageCircle,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

// DESIGN.md Screen 6A — Track Your Purchase lookup. Lookup and OTP actions
// are not available yet (docs/TASKS.md); do not imply details were checked.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

export function TrackForm() {
  const [lookupUnavailable, setLookupUnavailable] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookupUnavailable(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8">
      <section
        aria-label="Step 1: identification"
        className="flex flex-col gap-6 rounded-md border border-stone bg-white p-6 lg:p-8"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-body text-caption font-medium text-champagne-dark">
              Step 1 of 2 · Identification
            </p>
            <span className="inline-flex items-center rounded-full bg-stone/40 px-2.5 py-1 font-body text-caption text-slate">
              Initial Step
            </span>
          </div>
          <h2 className="font-heading text-h2 lg:text-h2-lg">
            Enter your purchase details
          </h2>
          <p className="font-body text-small text-slate">
            Use the reference code provided on your reservation voucher or
            proforma invoice. Lookup is not connected yet; your details will
            not be sent.
          </p>
        </div>

        <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label htmlFor="track-reference" className={labelClasses}>
              Purchase Reference Number
            </label>
            <div className="relative">
              <input
                id="track-reference"
                name="reference"
                type="text"
                required
                className={`${inputClasses} pr-12`}
              />
              <Receipt
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-mist"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="track-phone" className={labelClasses}>
              Registered Phone Number
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-4 top-1/2 -translate-y-1/2 font-body text-body text-slate"
              >
                +254
              </span>
              <input
                id="track-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                className={`${inputClasses} pl-16`}
              />
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full">
            Check purchase status
            <ArrowRight aria-hidden="true" className="ml-2 size-5" strokeWidth={1.5} />
          </Button>
          {lookupUnavailable ? (
            <p role="alert" className="font-body text-small text-danger">
              Purchase lookup is not connected yet. Your details have not been
              sent or checked.
            </p>
          ) : null}
        </form>

        <div className="flex flex-wrap items-center gap-2 border-t border-stone pt-4">
          <MessageCircle aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          <p className="font-body text-small text-slate">
            Need help finding your reference?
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

        <p className="flex items-start gap-2 rounded-md bg-ivory p-3 font-body text-caption text-slate">
          <Lock aria-hidden="true" className="size-5 shrink-0 text-champagne" strokeWidth={1.5} />
          <span>
            Confidentiality note: In accordance with our security protocol,
            sensitive ownership documents and payment accounts are only
            accessible following two-factor verification.
          </span>
        </p>
      </section>
    </div>
  );
}
