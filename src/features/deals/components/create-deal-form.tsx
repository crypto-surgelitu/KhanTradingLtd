"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, ChevronDown, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SearchPicker } from "@/components/shared/search-picker";
import { createDeal } from "@/features/deals/actions";
import {
  searchCustomerOptions,
  searchVehicleOptions,
} from "@/features/deals/components/picker-search-actions";
import { DEAL_STAGES, DEAL_TYPES } from "@/features/deals/schemas";

// DESIGN.md Section 8 Admin Screen G — "New Deal" create form, toggled by the
// toolbar action (deals-toolbar.tsx links ?add=deal and the page renders this
// panel). The submit boundary calls createDeal (features/deals/actions.ts)
// with a plain object: the schema is `.strict()` and the boolean field does
// not survive FormData key collapse, so the payload is built explicitly.
// Typed errors map `error.message` to the banner and `error.fieldErrors`
// inline (Phase 4b pattern). Field classes are the admin ones from
// add-vehicle-form.tsx. customerId / vehicleId are typeahead pickers over
// the Phase B3 search contracts (name/phone/email and make/model/trim/year);
// the selected record id travels in a hidden input, and an empty selection
// surfaces the schema's "Select a customer / vehicle." error inline.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

type FieldErrors = Record<string, string[]>;

// Schema fields rendered inline; anything else surfaces in the banner so no
// message is lost.
const INLINE_FIELDS = [
  "customerId",
  "vehicleId",
  "type",
  "stage",
  "reference",
  "agreedPrice",
  "depositPaid",
  "balanceDue",
  "onHold",
];

// Display labels only — option values are the exact DEAL_TYPES / DEAL_STAGES
// enums the schema takes (stage titles match the pipeline board, which uses
// the DESIGN.md Section 7.1 names).
const TYPE_LABELS: Record<(typeof DEAL_TYPES)[number], string> = {
  LOCAL_STOCK: "Local stock",
  IMPORT: "Import order",
};

const STAGE_LABELS: Record<(typeof DEAL_STAGES)[number], string> = {
  ENQUIRY_RECEIVED: "Enquiry Received",
  VEHICLE_RESERVED: "Vehicle Reserved",
  DOCUMENTS_SUBMITTED: "Documents Submitted",
  PAYMENT_FINANCING: "Payment / Financing",
  OWNERSHIP_INSURANCE: "Ownership & Insurance",
  FINAL_INSPECTION: "Final Inspection",
  COMPLETED: "Completed",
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

function SelectField({
  id,
  name,
  label,
  options,
  errors,
  errorId,
}: {
  id: string;
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
  errors: FieldErrors;
  errorId: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClasses}>
        {label}
        <span aria-hidden="true" className="text-danger"> *</span>
      </label>
      <div className="relative">
        <select
          id={id}
          name={name}
          defaultValue={options[0]?.value}
          aria-invalid={errors[name]?.length ? true : undefined}
          aria-describedby={errors[name]?.length ? errorId : undefined}
          className={`${fieldClass(name, errors)} appearance-none pr-10`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
          strokeWidth={1.5}
        />
      </div>
      {renderFieldErrors(errors[name], errorId)}
    </div>
  );
}

export function CreateDealForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [createdId, setCreatedId] = useState("");

  const extraMessages = Object.entries(fieldErrors)
    .filter(([key]) => !INLINE_FIELDS.includes(key))
    .flatMap(([, messages]) => messages)
    .filter((message) => message !== formError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await createDeal({
        customerId: String(data.get("customerId") ?? ""),
        vehicleId: String(data.get("vehicleId") ?? ""),
        type: String(data.get("type") ?? ""),
        stage: String(data.get("stage") ?? ""),
        reference: String(data.get("reference") ?? ""),
        agreedPrice: String(data.get("agreedPrice") ?? ""),
        depositPaid: String(data.get("depositPaid") ?? ""),
        balanceDue: String(data.get("balanceDue") ?? ""),
        onHold: data.get("onHold") === "on",
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
      } else {
        setCreatedId(result.data.id);
        formRef.current?.reset();
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setFormError("The deal could not be created. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="create-deal-heading"
      className="mb-8 rounded-md border border-stone bg-white p-6 shadow-sm"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-4">
        <div className="flex items-center gap-2">
          <Plus aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
          <h2 id="create-deal-heading" className="font-heading text-h3 text-ink lg:text-h3-lg">
            New Deal
          </h2>
        </div>
        <Link href="/admin/deals" className={buttonVariants({ variant: "secondary" })}>
          Close
        </Link>
      </div>

      {createdId ? (
        <article role="status" className="flex items-start gap-3 rounded-md bg-success/10 p-4">
          <CheckCircle
            aria-hidden="true"
            className="size-6 shrink-0 text-success"
            strokeWidth={1.5}
          />
          <div className="flex flex-col gap-1">
            <p className="font-body text-small font-medium text-ink">
              Deal created.
            </p>
            <Link
              href={`/admin/deals/${createdId}`}
              className="font-body text-small text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
            >
              Open deal detail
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
              <label htmlFor="deal-customer-id" className={labelClasses}>
                Customer
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <SearchPicker
                id="deal-customer-id"
                name="customerId"
                required
                placeholder="Search by name, phone or email"
                search={searchCustomerOptions}
                className={fieldClass("customerId", fieldErrors)}
                ariaInvalid={fieldErrors.customerId?.length ? true : undefined}
                ariaDescribedBy={
                  fieldErrors.customerId?.length
                    ? "deal-customer-id-error"
                    : "deal-customer-id-hint"
                }
              />
              <p id="deal-customer-id-hint" className="font-body text-caption text-mist">
                Type at least 2 characters, then pick a customer.
              </p>
              {renderFieldErrors(fieldErrors.customerId, "deal-customer-id-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="deal-vehicle-id" className={labelClasses}>
                Vehicle
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <SearchPicker
                id="deal-vehicle-id"
                name="vehicleId"
                required
                placeholder="Search by make, model or year"
                search={searchVehicleOptions}
                className={fieldClass("vehicleId", fieldErrors)}
                ariaInvalid={fieldErrors.vehicleId?.length ? true : undefined}
                ariaDescribedBy={
                  fieldErrors.vehicleId?.length
                    ? "deal-vehicle-id-error"
                    : "deal-vehicle-id-hint"
                }
              />
              <p id="deal-vehicle-id-hint" className="font-body text-caption text-mist">
                Type at least 2 characters, then pick a vehicle.
              </p>
              {renderFieldErrors(fieldErrors.vehicleId, "deal-vehicle-id-error")}
            </div>

            <SelectField
              id="deal-type"
              name="type"
              label="Type"
              options={DEAL_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] }))}
              errors={fieldErrors}
              errorId="deal-type-error"
            />

            <SelectField
              id="deal-stage"
              name="stage"
              label="Stage"
              options={DEAL_STAGES.map((value) => ({ value, label: STAGE_LABELS[value] }))}
              errors={fieldErrors}
              errorId="deal-stage-error"
            />

            <div className="flex flex-col gap-2 lg:col-span-2">
              <label htmlFor="deal-reference" className={labelClasses}>
                Reference
              </label>
              <input
                id="deal-reference"
                name="reference"
                type="text"
                aria-invalid={fieldErrors.reference?.length ? true : undefined}
                aria-describedby={fieldErrors.reference?.length ? "deal-reference-error" : undefined}
                className={fieldClass("reference", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.reference, "deal-reference-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="deal-agreed-price" className={labelClasses}>
                Agreed price (KSh)
              </label>
              <input
                id="deal-agreed-price"
                name="agreedPrice"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                aria-invalid={fieldErrors.agreedPrice?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.agreedPrice?.length ? "deal-agreed-price-error" : undefined
                }
                className={fieldClass("agreedPrice", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.agreedPrice, "deal-agreed-price-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="deal-deposit-paid" className={labelClasses}>
                Deposit paid (KSh)
              </label>
              <input
                id="deal-deposit-paid"
                name="depositPaid"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                aria-invalid={fieldErrors.depositPaid?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.depositPaid?.length ? "deal-deposit-paid-error" : undefined
                }
                className={fieldClass("depositPaid", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.depositPaid, "deal-deposit-paid-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="deal-balance-due" className={labelClasses}>
                Balance due (KSh)
              </label>
              <input
                id="deal-balance-due"
                name="balanceDue"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                aria-invalid={fieldErrors.balanceDue?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.balanceDue?.length ? "deal-balance-due-error" : undefined
                }
                className={fieldClass("balanceDue", fieldErrors)}
              />
              {renderFieldErrors(fieldErrors.balanceDue, "deal-balance-due-error")}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="deal-on-hold"
                className="flex min-h-11 items-center gap-2 font-body text-small font-medium text-ink"
              >
                <input
                  id="deal-on-hold"
                  name="onHold"
                  type="checkbox"
                  className="size-5 rounded-full border-stone accent-ink"
                />
                On hold
              </label>
              {renderFieldErrors(fieldErrors.onHold, "deal-on-hold-error")}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone pt-6">
            <button
              type="submit"
              disabled={pending}
              className={buttonVariants({ variant: "primary" })}
            >
              {pending ? "Saving..." : "Create deal"}
            </button>
            <Link href="/admin/deals" className={buttonVariants({ variant: "secondary" })}>
              Cancel
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}
