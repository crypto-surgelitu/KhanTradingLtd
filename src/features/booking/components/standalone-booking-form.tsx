"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Gauge,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";
import {
  standaloneBookingDays,
  standaloneBookingLanguages,
  standaloneBookingMonth,
  standaloneBookingTimeSlots,
  standaloneBookingVehicles,
} from "@/features/booking/mocks";

// DESIGN.md Screen 6C — standalone Book a Viewing flow
// (docs/design/book-viewing-standalone.json). The single client leaf for this
// screen: appointment-format toggle, vehicle dropdown with live preview, date
// strip and time-slot picker, contact fields and the consent gate. Presentational
// only. TODO(KHANS TRADING Ltd / backend): wire this form to the viewing-booking
// server action in features/viewings/actions.ts (docs/TASKS.md) — no submit
// logic is invented here, and the export's confirmation dialog (below) opens
// only once that wiring lands.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

const stepEyebrowClasses =
  "mb-1 block font-body text-eyebrow uppercase text-champagne-dark";

function formatChipClasses(selected: boolean) {
  return cn(
    "flex min-h-11 items-center justify-center gap-2.5 rounded-sm px-4 py-3 font-body text-button transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    selected ? "bg-white text-ink shadow-sm" : "text-slate hover:text-ink",
  );
}

function dayChipClasses(selected: boolean) {
  return cn(
    "flex min-h-11 min-w-11 flex-col items-center justify-center rounded-sm px-2 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    selected ? "bg-ink text-white shadow-md" : "bg-stone/40 text-slate hover:bg-stone",
  );
}

function dayDotClasses(availability: string, selected: boolean) {
  if (selected) return "size-1.5 rounded-full bg-champagne";
  if (availability === "limited") return "size-1.5 rounded-full bg-warning";
  if (availability === "unavailable") return "size-1.5 rounded-full bg-mist";
  return "size-1.5 rounded-full bg-success";
}

const availabilityText: Record<string, string> = {
  available: "Available",
  limited: "Limited availability",
  unavailable: "Unavailable",
};

function slotChipClasses(selected: boolean) {
  return cn(
    "min-h-11 rounded-sm px-3 py-3 font-body text-small transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    selected ? "bg-ink text-white shadow-md" : "bg-stone/40 text-ink hover:bg-stone",
  );
}

export function StandaloneBookingForm() {
  const [format, setFormat] = useState<"viewing" | "testdrive">("viewing");
  const [vehicleId, setVehicleId] = useState("defender");
  const [dayNum, setDayNum] = useState("22");
  const [slot, setSlot] = useState("02:00 PM");
  const [agreed, setAgreed] = useState(false);

  const vehicle =
    standaloneBookingVehicles.find((item) => item.id === vehicleId) ??
    standaloneBookingVehicles[0];
  const day =
    standaloneBookingDays.find((item) => item.num === dayNum) ??
    standaloneBookingDays[0];

  return (
    <>
      <form className="flex flex-col gap-12" noValidate>
        {/* STEP 1: Appointment format and vehicle selection */}
        <section aria-label="Appointment type and vehicle" className="flex flex-col gap-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <span className={stepEyebrowClasses}>Step 01</span>
              <h2 className="font-heading text-h3 lg:text-h3-lg">
                Appointment Type &amp; Vehicle
              </h2>
            </div>
            <span className="hidden font-body text-caption text-slate sm:inline">
              Individual showroom reservation
            </span>
          </div>

          <div>
            <span id="format-label" className={cn(labelClasses, "mb-2 block")}>
              Select Preferred Format
            </span>
            <div
              role="group"
              aria-labelledby="format-label"
              className="grid grid-cols-1 gap-1.5 rounded-sm bg-stone/40 p-1.5 sm:grid-cols-2"
            >
              <button
                type="button"
                aria-pressed={format === "viewing"}
                onClick={() => setFormat("viewing")}
                className={formatChipClasses(format === "viewing")}
              >
                <Eye aria-hidden="true" className="size-5 text-champagne-dark" strokeWidth={1.5} />
                Showroom Viewing &amp; Ramp Review
              </button>
              <button
                type="button"
                aria-pressed={format === "testdrive"}
                onClick={() => setFormat("testdrive")}
                className={formatChipClasses(format === "testdrive")}
              >
                <Gauge aria-hidden="true" className="size-5" strokeWidth={1.5} />
                Accompanied Test Drive
              </button>
            </div>
            <div className="mt-3 flex items-start gap-3 rounded-sm bg-champagne-tint/60 p-3">
              <BadgeCheck
                aria-hidden="true"
                className="size-5 shrink-0 text-champagne-dark"
                strokeWidth={1.5}
              />
              <p className="font-body text-small text-ink">
                <span className="font-medium">Verification Note:</span> Please
                present your original valid Kenyan NTSA or International Driving
                Licence upon showroom reception.
              </p>
            </div>
            <input type="hidden" name="format" value={format} />
          </div>

          <div>
            <label htmlFor="standalone-vehicle" className={cn(labelClasses, "mb-2 block")}>
              Select Vehicle of Interest
            </label>
            <div className="relative">
              <select
                id="standalone-vehicle"
                name="vehicle"
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                className={cn(inputClasses, "appearance-none pr-10")}
              >
                {standaloneBookingVehicles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.optionLabel}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-md bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-sm bg-stone">
                <Image
                  src="/images/book-viewing-standalone/preview-defender.webp"
                  alt="SAMPLE vehicle photo: refined contemporary Land Rover Defender 110 in Carpathian Grey parked inside a luxury automotive showroom under soft studio lighting."
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 font-body text-caption text-success">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                    {vehicle.status}
                  </span>
                  <span className="font-body text-caption text-mist">{vehicle.stock}</span>
                </div>
                <p className="font-heading text-h3 text-ink">{vehicle.title}</p>
                <p className="font-body text-small text-slate">{vehicle.specs}</p>
              </div>
            </div>
            <div className="sm:border-l sm:border-stone sm:pl-6 sm:text-right">
              <span className="block font-body text-caption text-mist">Listed Price</span>
              <span className="font-heading text-price text-ink">{vehicle.price}</span>
            </div>
          </div>
        </section>

        {/* STEP 2: Date and time selection */}
        <section aria-label="Date and time selection" className="flex flex-col gap-6 border-t border-stone pt-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <span className={stepEyebrowClasses}>Step 02</span>
              <h2 className="font-heading text-h3 lg:text-h3-lg">Date &amp; Time Selection</h2>
            </div>
            <span className="hidden font-body text-caption text-slate sm:inline">
              60-minute private appointment
            </span>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span id="date-label" className={labelClasses}>
                Select Preferred Date
              </span>
              <div className="flex items-center gap-2">
                <span className="font-body text-small font-medium text-ink">
                  {standaloneBookingMonth}
                </span>
                <div className="flex items-center gap-1">
                  {/* TODO(KHANS TRADING Ltd / backend): week paging follows the
                      availability contract once it exists (docs/TASKS.md). */}
                  <button
                    type="button"
                    aria-label="Previous week"
                    className="flex size-7 items-center justify-center rounded-sm bg-stone/40 text-slate transition-colors hover:bg-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next week"
                    className="flex size-7 items-center justify-center rounded-sm bg-stone/40 text-slate transition-colors hover:bg-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
            <div
              role="group"
              aria-labelledby="date-label"
              className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-7"
            >
              {standaloneBookingDays.map((item) => (
                <button
                  key={item.num}
                  type="button"
                  aria-pressed={dayNum === item.num}
                  onClick={() => setDayNum(item.num)}
                  className={dayChipClasses(dayNum === item.num)}
                >
                  <span className="font-body text-caption uppercase">{item.day}</span>
                  <span className="my-0.5 font-heading text-h3">{item.num}</span>
                  <span
                    aria-hidden="true"
                    className={dayDotClasses(item.availability, dayNum === item.num)}
                  />
                  <span className="sr-only">{availabilityText[item.availability]}</span>
                </button>
              ))}
            </div>
            <input type="hidden" name="date" value={day.label} />
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span id="slot-label" className={labelClasses}>
                Select Dedicated Time Slot
              </span>
              <span className="font-body text-caption text-slate">East Africa Time (GMT+3)</span>
            </div>
            <div
              role="group"
              aria-labelledby="slot-label"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
            >
              {standaloneBookingTimeSlots.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={slot === time}
                  onClick={() => setSlot(time)}
                  className={slotChipClasses(slot === time)}
                >
                  {time}
                </button>
              ))}
            </div>
            <input type="hidden" name="time" value={slot} />
            <p className="mt-2 flex items-center gap-1.5 font-body text-caption text-slate">
              <Lock aria-hidden="true" className="size-4 text-champagne-dark" strokeWidth={1.5} />
              60 minutes private slot reserved exclusively for your party.
            </p>
          </div>
        </section>

        {/* STEP 3: Client details */}
        <section aria-label="Client details" className="flex flex-col gap-6 border-t border-stone pt-6">
          <div>
            <span className={stepEyebrowClasses}>Step 03</span>
            <h2 className="font-heading text-h3 lg:text-h3-lg">
              Client Details &amp; Dossier Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="standalone-name" className={labelClasses}>
                Full Legal Name *
              </label>
              <input
                id="standalone-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                placeholder="e.g. David Mwangi Kariuki"
                className={inputClasses}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="standalone-phone" className={labelClasses}>
                Mobile Phone (WhatsApp Active) *
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 font-body text-small text-slate"
                >
                  +254
                </span>
                <input
                  id="standalone-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  placeholder="712 345 678"
                  className={cn(inputClasses, "pl-16")}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="standalone-email" className={labelClasses}>
                Corporate or Personal Email *
              </label>
              <input
                id="standalone-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@domain.co.ke"
                className={inputClasses}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="standalone-language" className={labelClasses}>
                Preferred Language / Advisor
              </label>
              <div className="relative">
                <select
                  id="standalone-language"
                  name="language"
                  className={cn(inputClasses, "appearance-none pr-10")}
                >
                  {standaloneBookingLanguages.map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                  strokeWidth={1.5}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="standalone-notes" className={labelClasses}>
                Trade-in Appraisal Details or Specific Technical Inquiries
                (Optional)
              </label>
              <textarea
                id="standalone-notes"
                name="notes"
                rows={3}
                placeholder="Provide vehicle details if trading in, request export documentation, or mention dietary preferences for lounge refreshments..."
                className="w-full rounded-sm border border-stone bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
            </div>
          </div>

          <label
            htmlFor="standalone-consent"
            className="flex min-h-11 cursor-pointer items-start gap-3 font-body text-small text-slate"
          >
            <input
              id="standalone-consent"
              name="consent"
              type="checkbox"
              required
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-1 size-4 rounded border-stone accent-ink"
            />
            <span>
              I agree to the confidential processing of my contact information in
              accordance with KHANS TRADING&apos;s{" "}
              <Link
                href="/privacy"
                className="text-ink underline decoration-champagne decoration-1 underline-offset-4"
              >
                Privacy Policy
              </Link>{" "}
              and authorize viewing appointment reminders.
            </span>
          </label>
        </section>

        {/* Primary submit action */}
        <div className="flex flex-col items-center gap-3 border-t border-stone pt-6">
          <button
            type="submit"
            disabled={!agreed}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-sm bg-ink px-8 font-body text-button text-white transition-colors hover:bg-graphite active:scale-98 disabled:cursor-not-allowed disabled:bg-mist sm:w-auto"
          >
            <Calendar aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
            Confirm Showroom Appointment
          </button>
          <p className="flex items-center gap-2 font-body text-caption text-slate">
            <ShieldCheck aria-hidden="true" className="size-4 text-success" strokeWidth={1.5} />
            Instant confirmation via WhatsApp &amp; SMS • Free cancellation up to
            2 hours prior
          </p>
        </div>
      </form>

      {/* Export's confirmation dialog (success state). Hidden until the
          backend submission wiring above lands; then it opens with the
          selected values. */}
      <div
        hidden
        role="dialog"
        aria-modal="true"
        aria-labelledby="standalone-success-title"
        className="fixed inset-0 z-50 bg-ink/60 p-4"
      >
        <div className="mx-auto mt-24 w-full max-w-lg rounded-lg bg-white p-8 shadow-lg">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-champagne-tint text-champagne-dark">
            <CheckCircle aria-hidden="true" className="size-8" strokeWidth={1.5} />
          </div>
          <h2
            id="standalone-success-title"
            className="mb-2 text-center font-heading text-h2 lg:text-h2-lg"
          >
            Viewing Requested
          </h2>
          <p className="mb-6 text-center font-body text-body text-slate">
            Your appointment dossier has been reserved. A confirmation SMS and
            WhatsApp calendar pass will be transmitted to your registered Kenyan
            number.
          </p>
          <dl className="mb-6 space-y-2 rounded-md bg-ivory p-4 font-body text-small">
            <div className="flex justify-between gap-4">
              <dt className="text-mist">Vehicle:</dt>
              <dd className="font-medium text-ink">{vehicle.title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mist">Reserved Time:</dt>
              <dd className="font-medium text-ink">
                {day.label} at {slot}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mist">Showroom:</dt>
              <dd className="font-medium text-ink">{siteConfig.address}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="h-12 w-full rounded-sm bg-ink font-body text-button text-white transition-colors hover:bg-graphite"
          >
            Return to Overview
          </button>
        </div>
      </div>
    </>
  );
}
