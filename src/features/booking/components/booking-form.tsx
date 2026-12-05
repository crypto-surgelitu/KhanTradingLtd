"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Gauge,
  Lock,
  MessageCircle,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/shared/turnstile-widget";
import { cn } from "@/lib/utils";
import { submitBooking } from "@/features/booking/actions";
import {
  bookingAfternoonSlots,
  bookingDaySlots,
  bookingMorningSlots,
} from "@/features/booking/mocks";

// DESIGN.md Screen 6C booking flow. The single client leaf for this screen:
// session-type selection, date and time-slot pickers and the terms checkbox
// gating the submit button. Submit calls submitBooking
// (features/booking/actions.ts) with an explicitly mapped payload: the input
// schema is `.strict()` and the bookings table has no session-type column, so
// `session_type` stays in the UI and is never sent (docs/TASKS.md).

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

// Schema fields annotated inline; any other backend field error (vehicleId,
// date, consent) is surfaced in the banner so no message is lost.
const INLINE_FIELDS = ["name", "email", "phone", "notes"];

type FieldErrors = Record<string, string[]>;

const SLOT_PATTERN = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/;

// The mock day chips carry only a day-of-month, so resolve the selection to
// the next future occurrence of that day; the schema rejects past dates and
// anything beyond its 90-day window (features/booking/schemas.ts).
function resolveBookingDate(dayNum: string, slot: string): string | null {
  const targetDay = Number.parseInt(dayNum, 10);
  const match = SLOT_PATTERN.exec(slot);
  if (!Number.isInteger(targetDay) || !match) return null;

  const hour = (Number.parseInt(match[1], 10) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  const minute = Number.parseInt(match[2], 10);
  const now = new Date();

  for (let offset = 0; offset < 4; offset += 1) {
    const probe = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = probe.getFullYear();
    const monthIndex = probe.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    if (targetDay < 1 || targetDay > daysInMonth) continue;

    // Kenya runs on EAT (UTC+3): build the instant from the intended wall
    // clock so the visitor's own timezone cannot shift it.
    if (Date.UTC(year, monthIndex, targetDay, hour - 3, minute) <= now.getTime()) {
      continue;
    }

    const pad = (value: number) => String(value).padStart(2, "0");
    return `${year}-${pad(monthIndex + 1)}-${pad(targetDay)}T${pad(hour)}:${pad(minute)}:00+03:00`;
  }

  return null;
}

// Renders every backend message for a field verbatim; the first one carries
// the id the input's aria-describedby points at.
function renderFieldErrors(messages: string[] | undefined, id: string) {
  if (!messages || messages.length === 0) return null;
  return messages.map((message, index) => (
    <p
      key={`${id}-${index}`}
      id={index === 0 ? id : `${id}-${index}`}
      className="mt-2 font-body text-small text-danger"
    >
      {message}
    </p>
  ));
}

const sessionCardClasses =
  "flex cursor-pointer flex-col gap-2 rounded-md border border-stone bg-white p-6 transition-colors peer-checked:border-ink peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink";

function dayChipClasses(status: string, selected: boolean) {
  return cn(
    "flex min-h-11 flex-col items-center justify-center rounded-md border px-4 py-2 font-body text-caption",
    status === "Booked"
      ? "cursor-not-allowed border-stone bg-stone/40 text-mist"
      : selected
        ? "border-ink bg-ink text-white"
        : "border-stone bg-white text-ink transition-colors hover:border-slate/60",
  );
}

function slotChipClasses(selected: boolean) {
  return cn(
    "min-h-11 rounded-sm border px-4 font-body text-small transition-colors",
    selected
      ? "border-ink bg-ink text-white"
      : "border-stone bg-white text-ink hover:border-slate/60",
  );
}

export function BookingForm() {
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [agreed, setAgreed] = useState(false);
  const [day, setDay] = useState("29");
  const [slot, setSlot] = useState("11:00 AM");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmationId, setConfirmationId] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const params = useParams<{ id: string }>();

  const extraMessages = Object.entries(fieldErrors)
    .filter(([key]) => !INLINE_FIELDS.includes(key))
    .flatMap(([, messages]) => messages)
    .filter((message) => message !== formError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !agreed) return;
    const data = new FormData(event.currentTarget);

    const date = resolveBookingDate(day, slot);
    if (!date) {
      setFormError("Please choose a date and time slot.");
      turnstileRef.current?.reset();
      return;
    }

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      // Explicit mapping only: the schema is `.strict()` and `session_type`
      // has no column, so it is collected by the form but never sent.
      const result = await submitBooking({
        vehicleId: params.id ?? "",
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        phone: String(data.get("phone") ?? ""),
        date,
        notes: String(data.get("notes") ?? ""),
        consent: data.get("consent") === "on",
        ...(turnstileToken ? { turnstileToken } : {}),
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
      } else {
        setConfirmationId(result.data.id);
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setFormError("We could not request that booking. Please try again.");
    } finally {
      turnstileRef.current?.reset();
      setPending(false);
    }
  }

  if (confirmationId) {
    return (
      <article
        role="status"
        className="flex items-start gap-3 rounded-lg border border-stone/10 bg-white p-6 shadow-sm"
      >
        <CheckCircle
          aria-hidden="true"
          className="size-6 shrink-0 text-success"
          strokeWidth={1.5}
        />
        <div className="flex flex-col gap-1">
          <p className="font-body text-eyebrow uppercase text-slate">
            Booking Request Received
          </p>
          <p className="font-body text-small text-slate">
            Thank you. The showroom will confirm your appointment by WhatsApp
            or SMS.
          </p>
        </div>
      </article>
    );
  }

  return (
    <form className="flex flex-col gap-8" noValidate onSubmit={handleSubmit}>
      {formError ? (
        <div role="alert" className="flex items-start gap-2 rounded-sm bg-danger/10 p-3">
          <AlertCircle aria-hidden="true" className="size-5 shrink-0 text-danger" strokeWidth={1.5} />
          <div className="flex flex-col gap-1">
            <p className="font-body text-small text-danger">{formError}</p>
            {extraMessages.map((message) => (
              <p key={message} className="font-body text-small text-danger">{message}</p>
            ))}
          </div>
        </div>
      ) : null}

      <section aria-label="Appointment type" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-h2 lg:text-h2-lg">
            Select Session Experience
          </h2>
          <span className="inline-flex items-center rounded-full bg-champagne-tint px-2.5 py-1 font-body text-caption font-medium text-champagne-dark">
            Complimentary Service
          </span>
        </div>

        <fieldset className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <legend className="sr-only">Session experience</legend>
          <label>
            <input type="radio" name="session_type" value="viewing" defaultChecked className="peer sr-only" />
            <div className={sessionCardClasses}>
              <SearchCheck aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
              <p className="font-heading text-h3 lg:text-h3-lg">Private Viewing</p>
              <p className="font-body text-small text-slate">
                Acoustic lounge inspection, paint thickness audit &amp; underbody
                review
              </p>
            </div>
          </label>
          <label>
            <input type="radio" name="session_type" value="test_drive" className="peer sr-only" />
            <div className={sessionCardClasses}>
              <Gauge aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
              <p className="font-heading text-h3 lg:text-h3-lg">
                Dynamic Test Drive
              </p>
              <p className="font-body text-small text-slate">
                Engine throttle assessment, 4WD high/low test, and open highway
                drive
              </p>
            </div>
          </label>
        </fieldset>

        <p className="flex items-start gap-2 rounded-md bg-champagne-tint p-3 font-body text-small text-slate">
          <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-champagne-dark" strokeWidth={1.5} />
          <span>
            <span className="font-medium text-ink">Test Drive Requirement:</span>{" "}
            Please ensure you bring your valid physical Driving Licence (or
            valid international driving permit) to your appointment. Our
            concierge will verify validity prior to ignition release.
          </span>
        </p>
      </section>

      <section aria-label="Schedule" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h2 lg:text-h2-lg">
            Select Date &amp; Time Slot
          </h2>
          <p className="font-body text-small text-slate">
            Showroom visits are allocated for 60 uninterrupted minutes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-body text-caption text-slate">
            <span aria-hidden="true" className="size-2 rounded-full bg-ink" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5 font-body text-caption text-slate">
            <span aria-hidden="true" className="size-2 rounded-full bg-stone" />
            Fully Booked
          </span>
        </div>

        <ul className="flex flex-wrap gap-3">
          {bookingDaySlots.map((entry) => {
            // Mirrors the value submitted: the chip the visitor picked is the
            // day sent to submitBooking.
            const selected = day === entry.num && entry.status !== "Booked";
            return (
              <li key={`${entry.day}-${entry.num}`}>
                <button
                  type="button"
                  disabled={entry.status === "Booked"}
                  aria-pressed={selected}
                  onClick={() => setDay(entry.num)}
                  className={dayChipClasses(entry.status, selected)}
                >
                  <span>{entry.day}</span>
                  <span className="font-heading text-h3 lg:text-h3-lg">{entry.num}</span>
                  <span>{entry.status}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="flex items-center gap-2 pt-2 font-body text-small font-medium text-ink">
          Morning Slots
        </p>
        <ul className="flex flex-wrap gap-3">
          {bookingMorningSlots.map((entry) => (
            <li key={entry.time}>
              <button
                type="button"
                aria-pressed={slot === entry.time}
                onClick={() => setSlot(entry.time)}
                className={cn(slotChipClasses(slot === entry.time), "flex items-center gap-2")}
              >
                {slot === entry.time ? (
                  <CheckCircle aria-hidden="true" className="size-4" strokeWidth={1.5} />
                ) : null}
                {entry.time}
              </button>
            </li>
          ))}
        </ul>

        <p className="flex items-center gap-2 pt-2 font-body text-small font-medium text-ink">
          Afternoon Slots
        </p>
        <ul className="flex flex-wrap gap-3">
          {bookingAfternoonSlots.map((entry) => (
            <li key={entry.time}>
              <button
                type="button"
                aria-pressed={slot === entry.time}
                onClick={() => setSlot(entry.time)}
                className={slotChipClasses(slot === entry.time)}
              >
                {entry.time}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Contact details" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-h2 lg:text-h2-lg">Your Information</h2>
          <p className="font-body text-small text-slate">
            We will direct the showroom gate clearance and concierge pass to
            these details.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="booking-name" className={labelClasses}>
              Full Name
            </label>
            <input
              id="booking-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              aria-required="true"
              aria-invalid={fieldErrors.name?.length ? true : undefined}
              aria-describedby={fieldErrors.name?.length ? "booking-name-error" : undefined}
              className={`${inputClasses}${fieldErrors.name?.length ? " border-danger" : ""}`}
            />
            {renderFieldErrors(fieldErrors.name, "booking-name-error")}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="booking-phone" className={labelClasses}>
              Registered Phone (WhatsApp active)
            </label>
            <div className="relative">
              <input
                id="booking-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                aria-required="true"
                aria-invalid={fieldErrors.phone?.length ? true : undefined}
                aria-describedby={fieldErrors.phone?.length ? "booking-phone-error" : undefined}
                className={`${inputClasses} pr-12${fieldErrors.phone?.length ? " border-danger" : ""}`}
              />
              <MessageCircle
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-mist"
                strokeWidth={1.5}
              />
            </div>
            {renderFieldErrors(fieldErrors.phone, "booking-phone-error")}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="booking-email" className={labelClasses}>
              Email Address
            </label>
            <input
              id="booking-email"
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={fieldErrors.email?.length ? true : undefined}
              aria-describedby={fieldErrors.email?.length ? "booking-email-error" : undefined}
              className={`${inputClasses}${fieldErrors.email?.length ? " border-danger" : ""}`}
            />
            {renderFieldErrors(fieldErrors.email, "booking-email-error")}
            <p className="font-body text-caption text-mist">
              Optional · For calendar invite
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="booking-notes" className={labelClasses}>
              Special Inquiries or Focus Areas
            </label>
            <textarea
              id="booking-notes"
              name="notes"
              rows={3}
              defaultValue="Please prepare Japanese CarVX inspection sheet and test drive on open bypass route."
              aria-invalid={fieldErrors.notes?.length ? true : undefined}
              aria-describedby={fieldErrors.notes?.length ? "booking-notes-error" : undefined}
              className={`w-full rounded-sm border border-stone bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink${fieldErrors.notes?.length ? " border-danger" : ""}`}
            />
            {renderFieldErrors(fieldErrors.notes, "booking-notes-error")}
          </div>
        </div>
      </section>

      <label
        htmlFor="booking-consent"
        className="flex min-h-11 cursor-pointer items-start gap-2 font-body text-small text-slate"
      >
        <input
          id="booking-consent"
          name="consent"
          type="checkbox"
          required
          aria-required="true"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          aria-invalid={fieldErrors.consent?.length ? true : undefined}
          aria-describedby={fieldErrors.consent?.length ? "booking-consent-error" : undefined}
          className="mt-1 size-4 rounded border-stone accent-ink"
        />
        <span>
          I agree to the processing of my details as described in the{" "}
          <Link
            href="/privacy"
            className="text-ink underline decoration-champagne decoration-1 underline-offset-4"
          >
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {renderFieldErrors(fieldErrors.consent, "booking-consent-error")}

      <TurnstileWidget
        ref={turnstileRef}
        onChange={setTurnstileToken}
      />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="primary" disabled={!agreed || pending}>
          Confirm Booking
          <ArrowRight aria-hidden="true" className="ml-2 size-5" strokeWidth={1.5} />
        </Button>
        <p className="flex items-center gap-2 font-body text-caption text-slate">
          <Lock aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          No payment required. Free cancellation anytime.
        </p>
      </div>
    </form>
  );
}
