"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, ChevronDown, Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { updateCustomer } from "@/features/customers/actions";
import {
  CUSTOMER_SOURCES,
  NOTIFICATION_CHANNELS,
} from "@/features/customers/schemas";
import type { CustomerDetail } from "@/features/customers/queries";

// DESIGN.md Section 8 Admin Screen J — customer edit form (the header's
// "Edit" action), toggled by customer-profile-header.tsx linking
// ?edit=customer and the detail page rendering this panel. Inputs prefill
// from the getCustomerById record. Submits updateCustomer(id, editedObject)
// (features/customers/actions.ts) with the full edited object; the partial
// schema leaves omitted/undefined optional fields unchanged, so emptying
// email / KRA PIN / source does not clear them server-side (Phase 7c
// contract — docs/TASKS.md). Typed errors map `error.message` to the banner
// and `error.fieldErrors` inline (Phase B1 pattern); success refreshes the
// server-rendered profile. Field classes are the admin ones from
// add-vehicle-form.tsx.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

type FieldErrors = Record<string, string[]>;

// Schema fields rendered inline; anything else surfaces in the banner so no
// message is lost.
const INLINE_FIELDS = [
  "name",
  "email",
  "phone",
  "kraPin",
  "vip",
  "source",
  "notificationPrefs",
  "tags",
];

// Display labels only — option values are the exact CUSTOMER_SOURCES enums
// the schema takes (same strings the directory table and profile show).
const SOURCE_LABELS: Record<(typeof CUSTOMER_SOURCES)[number], string> = {
  WEBSITE: "Website",
  SHOWROOM: "Showroom walk-in",
  REFERRAL: "Referral",
  WHATSAPP: "WhatsApp concierge",
  SOURCING: "Sourcing request",
};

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

function fieldClass(field: keyof FieldErrors, errors: FieldErrors): string {
  return errors[field]?.length ? `${inputClasses} border-danger` : inputClasses;
}

export function EditCustomerForm({ customer }: { customer: CustomerDetail }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);

  // getCustomerById returns the source as its display label (and maps a null
  // source to "Website"), so prefill by reverse-mapping that label to the
  // enum. "Not specified" omits source from the payload (the schema enum has
  // no empty-to-undefined preprocess).
  const sourceValue =
    CUSTOMER_SOURCES.find((option) => SOURCE_LABELS[option] === customer.source) ?? "";

  const extraMessages = Object.entries(fieldErrors)
    .filter(([key]) => !INLINE_FIELDS.includes(key))
    .flatMap(([, messages]) => messages)
    .filter((message) => message !== formError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const source = String(data.get("source") ?? "");

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await updateCustomer(customer.id, {
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        phone: String(data.get("phone") ?? ""),
        kraPin: String(data.get("kraPin") ?? ""),
        vip: data.get("vip") === "on",
        ...(source ? { source } : {}),
        notificationPrefs: data.getAll("notificationPrefs").map(String),
        tags: String(data.get("tags") ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
      } else {
        setDone(true);
        formRef.current?.reset();
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setFormError("The customer could not be updated. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="edit-customer-heading"
      className="mb-12 rounded-md border border-stone bg-white p-6 shadow-sm"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-4">
        <div className="flex items-center gap-2">
          <Pencil aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
          <h2 id="edit-customer-heading" className="font-heading text-h3 text-ink lg:text-h3-lg">
            Edit Customer
          </h2>
        </div>
        <Link
          href={`/staff/customers/${customer.id}`}
          className={buttonVariants({ variant: "secondary" })}
        >
          Close
        </Link>
      </div>

      {done ? (
        <article role="status" className="flex items-start gap-3 rounded-md bg-success/10 p-4">
          <CheckCircle
            aria-hidden="true"
            className="size-6 shrink-0 text-success"
            strokeWidth={1.5}
          />
          <div className="flex flex-col gap-1">
            <p className="font-body text-small font-medium text-ink">
              Customer updated.
            </p>
            <Link
              href={`/staff/customers/${customer.id}`}
              className="font-body text-small text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
            >
              Back to the profile
            </Link>
          </div>
        </article>
      ) : (
        <form ref={formRef} noValidate onSubmit={handleSubmit}>
          {formError ? (
            <div role="alert" className="mb-6 flex items-start gap-2 rounded-sm bg-danger/10 p-3">
              <AlertCircle
                aria-hidden="true"
                className="size-5 shrink-0 text-danger"
                strokeWidth={1.5}
              />
              <div className="flex flex-col gap-1">
                <p className="font-body text-small text-danger">{formError}</p>
                {extraMessages.map((message) => (
                  <p key={message} className="font-body text-small text-danger">
                    {message}
                  </p>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-name" className={labelClasses}>
                Full name
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <input
                id="edit-customer-name"
                name="name"
                type="text"
                autoComplete="name"
                defaultValue={customer.name}
                required
                aria-invalid={fieldErrors.name?.length ? true : undefined}
                aria-describedby={fieldErrors.name?.length ? "edit-customer-name-error" : undefined}
                className={fieldClass("name", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.name, "edit-customer-name-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-phone" className={labelClasses}>
                Phone
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <input
                id="edit-customer-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+254 7XX XXX XXX"
                defaultValue={customer.phone}
                required
                aria-invalid={fieldErrors.phone?.length ? true : undefined}
                aria-describedby={fieldErrors.phone?.length ? "edit-customer-phone-error" : undefined}
                className={fieldClass("phone", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.phone, "edit-customer-phone-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-email" className={labelClasses}>
                Email
              </label>
              <input
                id="edit-customer-email"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={customer.email}
                aria-invalid={fieldErrors.email?.length ? true : undefined}
                aria-describedby={fieldErrors.email?.length ? "edit-customer-email-error" : undefined}
                className={fieldClass("email", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.email, "edit-customer-email-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-kra-pin" className={labelClasses}>
                KRA PIN
              </label>
              <input
                id="edit-customer-kra-pin"
                name="kraPin"
                type="text"
                placeholder="A009842155Z"
                defaultValue={customer.kraPin}
                aria-invalid={fieldErrors.kraPin?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.kraPin?.length ? "edit-customer-kra-pin-error" : undefined
                }
                className={fieldClass("kraPin", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.kraPin, "edit-customer-kra-pin-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-source" className={labelClasses}>
                Source
              </label>
              <div className="relative">
                <select
                  id="edit-customer-source"
                  name="source"
                  defaultValue={sourceValue}
                  aria-invalid={fieldErrors.source?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.source?.length ? "edit-customer-source-error" : undefined
                  }
                  className={`${fieldClass("source", fieldErrors)} appearance-none pr-10`}
                >
                  <option value="">Not specified</option>
                  {CUSTOMER_SOURCES.map((option) => (
                    <option key={option} value={option}>
                      {SOURCE_LABELS[option]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                  strokeWidth={1.5}
                />
              </div>
              {renderFieldErrors(fieldErrors.source, "edit-customer-source-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-customer-tags" className={labelClasses}>
                Tags
              </label>
              <input
                id="edit-customer-tags"
                name="tags"
                type="text"
                placeholder="Separate tags with commas"
                defaultValue={customer.tags.join(", ")}
                aria-invalid={fieldErrors.tags?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.tags?.length
                    ? "edit-customer-tags-error"
                    : "edit-customer-tags-hint"
                }
                className={fieldClass("tags", fieldErrors)}
              />
              <p id="edit-customer-tags-hint" className="font-body text-caption text-mist">
                Separate tags with commas.
              </p>
              {renderFieldErrors(fieldErrors.tags, "edit-customer-tags-error")}
            </div>

            <fieldset className="flex flex-col gap-2 lg:col-span-2">
              <legend className={labelClasses}>Notification preferences</legend>
              <div className="flex flex-wrap gap-4">
                {NOTIFICATION_CHANNELS.map((channel) => (
                  <label
                    key={channel}
                    htmlFor={`edit-customer-pref-${channel}`}
                    className="flex min-h-11 items-center gap-2 font-body text-small text-ink"
                  >
                    <input
                      id={`edit-customer-pref-${channel}`}
                      name="notificationPrefs"
                      type="checkbox"
                      value={channel}
                      defaultChecked={customer.notificationPrefs.includes(channel)}
                      className="size-5 rounded-full border-stone accent-ink"
                    />
                    {channel}
                  </label>
                ))}
              </div>
              {renderFieldErrors(fieldErrors.notificationPrefs, "edit-customer-prefs-error")}
            </fieldset>

            <div className="flex flex-col gap-2 lg:col-span-2">
              <label
                htmlFor="edit-customer-vip"
                className="flex min-h-11 items-center gap-2 font-body text-small font-medium text-ink"
              >
                <input
                  id="edit-customer-vip"
                  name="vip"
                  type="checkbox"
                  defaultChecked={customer.vip}
                  className="size-5 rounded-full border-stone accent-ink"
                />
                VIP client
              </label>
              {renderFieldErrors(fieldErrors.vip, "edit-customer-vip-error")}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone pt-6">
            <button
              type="submit"
              disabled={pending}
              className={buttonVariants({ variant: "primary" })}
            >
              {pending ? "Saving..." : "Save changes"}
            </button>
            <Link
              href={`/staff/customers/${customer.id}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              Cancel
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}
