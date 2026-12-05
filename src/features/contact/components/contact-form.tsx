"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle } from "lucide-react";
import { ConsentGate } from "@/components/shared/consent-gate";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/shared/turnstile-widget";
import { submitEnquiry } from "@/features/contact/actions";

// DESIGN.md Screen 5 contact form: labelled fields with standardized vertical
// rhythm (mb-2 label-to-input, gap-6 / mb-6 field-to-field), a 2-column desktop
// layout for Name/Phone and Email/Vehicle, full-width Message textarea, and the
// validation + confirmation states. Business details live in src/config/site.ts.
// The submit boundary calls submitEnquiry (features/contact/actions.ts) with an
// explicitly mapped payload: the input schema is `.strict()` and the free-text
// "vehicle of interest" / "I am interested in" values have no columns, so they
// are collected by the form but never sent (docs/TASKS.md, Phase 4b).

const inputClasses =
  "h-12 w-full rounded-lg border border-stone/20 bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/50";

const labelClasses = "mb-2 block font-body text-small font-medium text-ink";

// Schema fields annotated inline; any other backend field error (consent,
// vehicleId) is surfaced in the banner so no message is lost.
const INLINE_FIELDS = ["name", "phone", "email", "message", "consent"];

type FieldErrors = Record<string, string[]>;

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

export function ContactForm() {
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmationId, setConfirmationId] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const extraMessages = Object.entries(fieldErrors)
    .filter(([key]) => !INLINE_FIELDS.includes(key))
    .flatMap(([, messages]) => messages)
    .filter((message) => message !== formError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // ConsentGate owns the submit button and cannot show a pending state, so
    // the guard lives here to stop a double submission.
    if (pending) return;
    const data = new FormData(event.currentTarget);

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await submitEnquiry({
        name: String(data.get("name") ?? ""),
        phone: String(data.get("phone") ?? ""),
        email: String(data.get("email") ?? ""),
        message: String(data.get("message") ?? ""),
        consent: data.get("consent") === "on",
        ...(turnstileToken ? { turnstileToken } : {}),
        // No vehicleId: /contact is not reached from a vehicle page, so there
        // is no real Vehicle.id to offer — the free-text input is not one.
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
      setFormError("We could not send your message. Please try again.");
    } finally {
      turnstileRef.current?.reset();
      setPending(false);
    }
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      {confirmationId ? null : (
        <div className="rounded-lg border border-stone/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <span className="mb-2 block font-body text-eyebrow uppercase text-champagne-dark">
              Direct Enquiry
            </span>
            <h2 className="font-heading text-h2 text-ink lg:text-h2-lg">
              Send us a message
            </h2>
          </div>

          <form noValidate onSubmit={handleSubmit}>
            {formError ? (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2 rounded-sm bg-danger/10 p-3"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="size-5 shrink-0 text-danger"
                  strokeWidth={1.5}
                />
                <div className="flex flex-col gap-1">
                  <p className="font-body text-small text-danger">{formError}</p>
                  {extraMessages.map((message) => (
                    <p
                      key={message}
                      className="font-body text-small text-danger"
                    >
                      {message}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className={labelClasses}>
                  Full name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  aria-required="true"
                  aria-invalid={fieldErrors.name?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.name?.length ? "contact-name-error" : undefined
                  }
                  className={
                    fieldErrors.name?.length
                      ? `${inputClasses} border-danger`
                      : inputClasses
                  }
                />
                {renderFieldErrors(fieldErrors.name, "contact-name-error")}
              </div>

              <div>
                <label htmlFor="contact-phone" className={labelClasses}>
                  Phone
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  aria-required="true"
                  aria-invalid={fieldErrors.phone?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.phone?.length ? "contact-phone-error" : undefined
                  }
                  className={
                    fieldErrors.phone?.length
                      ? `${inputClasses} border-danger`
                      : inputClasses
                  }
                />
                {renderFieldErrors(fieldErrors.phone, "contact-phone-error")}
              </div>

              <div>
                <label htmlFor="contact-email" className={labelClasses}>
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={fieldErrors.email?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.email?.length ? "contact-email-error" : undefined
                  }
                  className={
                    fieldErrors.email?.length
                      ? `${inputClasses} border-danger`
                      : inputClasses
                  }
                />
                {renderFieldErrors(fieldErrors.email, "contact-email-error")}
              </div>

              <div>
                <label htmlFor="contact-vehicle" className={labelClasses}>
                  Vehicle of interest
                </label>
                <input
                  id="contact-vehicle"
                  name="vehicle"
                  type="text"
                  className={inputClasses}
                />
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="contact-interest" className={labelClasses}>
                  I am interested in
                </label>
                <select
                  id="contact-interest"
                  name="interest"
                  className={inputClasses}
                >
                  <option value="buying">Buying</option>
                  <option value="selling">Selling</option>
                  <option value="trade-in">Trade-in</option>
                  <option value="finance">Finance</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="contact-message" className={labelClasses}>
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  aria-invalid={fieldErrors.message?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.message?.length
                      ? "contact-message-error"
                      : undefined
                  }
                  className={`w-full rounded-lg border border-stone/20 bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/50${
                    fieldErrors.message?.length ? " border-danger" : ""
                  }`}
                />
                {renderFieldErrors(fieldErrors.message, "contact-message-error")}
              </div>
            </div>

            <ConsentGate error={fieldErrors.consent?.[0]}>
              <TurnstileWidget
                ref={turnstileRef}
                onChange={setTurnstileToken}
              />
            </ConsentGate>
          </form>
        </div>
      )}

      {confirmationId ? (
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
              Form Confirmation State Preview
            </p>
            <p className="font-body text-small text-slate">
              Message received — thank you. Our team will respond within one
              business day via your preferred channel.
            </p>
          </div>
        </article>
      ) : null}
    </div>
  );
}
