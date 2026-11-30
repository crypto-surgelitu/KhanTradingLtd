import { CheckCircle } from "lucide-react";
import { ConsentGate } from "@/components/shared/consent-gate";

// DESIGN.md Screen 5 contact form: labelled fields with standardized vertical
// rhythm (mb-2 label-to-input, gap-6 / mb-6 field-to-field), a 2-column desktop
// layout for Name/Phone and Email/Vehicle, full-width Message textarea, and the
// validation + confirmation states. Business details live in src/config/site.ts.

const inputClasses =
  "h-12 w-full rounded-lg border border-stone/20 bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/50";

const labelClasses = "mb-2 block font-body text-small font-medium text-ink";

export function ContactForm() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-lg border border-stone/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <span className="mb-2 block font-body text-eyebrow uppercase text-champagne-dark">
            Direct Enquiry
          </span>
          <h2 className="font-heading text-h2 text-ink lg:text-h2-lg">
            Send us a message
          </h2>
        </div>

        {/* TODO(KHANS TRADING Ltd / backend): wire this form to the contact
            server action in features/contact/actions.ts (see the NEEDS-BACKEND
            entry in docs/TASKS.md). Markup and states are complete; no submit
            logic is connected yet. */}
        <form noValidate>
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
                className={inputClasses}
              />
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
                aria-invalid="true"
                aria-describedby="contact-phone-error"
                className={`${inputClasses} border-danger`}
              />
              <p
                id="contact-phone-error"
                className="mt-2 font-body text-small text-danger"
              >
                Please enter a valid Kenyan phone number (e.g. +254 7XX XXX XXX).
              </p>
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
                className={inputClasses}
              />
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
                className="w-full rounded-lg border border-stone/20 bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/50"
              />
            </div>
          </div>

          <ConsentGate />
        </form>
      </div>

      <article className="flex items-start gap-3 rounded-lg border border-stone/10 bg-white p-6 shadow-sm">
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
    </div>
  );
}
