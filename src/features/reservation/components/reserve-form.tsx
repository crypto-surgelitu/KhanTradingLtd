"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { createReservation } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";

const INPUT_CLASSES =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const LABEL_CLASSES = "font-body text-small font-medium text-ink";

type ReserveFormProps = {
  vehicleSlug: string;
};

type ReservationDetails = {
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  viewingDate: string;
  depositAmount: string;
  paymentMethod: string;
  paymentReference: string;
  consent: boolean;
};

const INITIAL_DETAILS: ReservationDetails = {
  buyerName: "",
  buyerEmail: "",
  buyerPhone: "",
  viewingDate: "",
  depositAmount: "",
  paymentMethod: "",
  paymentReference: "",
  consent: false,
};

const STEPS = ["Details", "Deposit & Payment", "Confirmation"] as const;

export function ReserveForm({ vehicleSlug }: ReserveFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [details, setDetails] = useState(INITIAL_DETAILS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function updateField<K extends keyof ReservationDetails>(
    field: K,
    value: ReservationDetails[K],
  ) {
    setDetails((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (step === 1) {
      setStep(2);
      return;
    }

    if (step !== 2 || pending) return;

    setPending(true);
    setFieldErrors({});

    try {
      const result = await createReservation({
        vehicleSlug,
        buyerName: details.buyerName,
        buyerEmail: details.buyerEmail,
        buyerPhone: details.buyerPhone,
        viewingDate: details.viewingDate,
        depositAmount: details.depositAmount,
        paymentMethod: details.paymentMethod,
        paymentReference: details.paymentReference,
        consent: details.consent,
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setErrorMessage(result.error.message);
        return;
      }

      setReference(result.data.reference);
      setStep(3);
    } catch {
      setErrorMessage("Your reservation could not be submitted. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <ol aria-label="Reservation progress" className="flex flex-wrap gap-4">
        {STEPS.map((label, index) => {
          const currentStep = index + 1;
          const active = step === currentStep;
          const complete = step > currentStep;

          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={`font-body text-small ${
                active ? "font-semibold text-ink" : complete ? "text-success" : "text-mist"
              }`}
            >
              {currentStep}. {label}
            </li>
          );
        })}
      </ol>

      {step === 3 ? (
        <section
          aria-live="polite"
          className="flex flex-col gap-4 rounded-md border border-stone bg-white p-6"
        >
          <h2 className="font-heading text-h2 lg:text-h2-lg">
            Reservation request received
          </h2>
          <p className="font-body text-body text-slate">
            Your reference is{" "}
            <span className="font-semibold text-ink">{reference}</span>. Our team
            will follow up about the next steps.
          </p>
          <Link
            href="/vehicles"
            className="inline-flex min-h-11 w-fit items-center font-body text-small font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4"
          >
            Browse vehicles
          </Link>
        </section>
      ) : (
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          {errorMessage ? (
            <p role="alert" className="rounded-sm bg-danger/10 p-3 font-body text-small text-danger">
              {errorMessage}
            </p>
          ) : null}

          {step === 1 ? (
            <section aria-labelledby="reserve-details-heading" className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <h2 id="reserve-details-heading" className="font-heading text-h2 lg:text-h2-lg">
                  Your details
                </h2>
                <p className="font-body text-body text-slate">
                  Enter your contact details so the team can follow up about this vehicle.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="reserve-name"
                  label="Full name"
                  name="buyerName"
                  value={details.buyerName}
                  error={fieldErrors.buyerName?.[0]}
                  onChange={(value) => updateField("buyerName", value)}
                  required
                />
                <Field
                  id="reserve-email"
                  label="Email"
                  name="buyerEmail"
                  type="email"
                  value={details.buyerEmail}
                  error={fieldErrors.buyerEmail?.[0]}
                  onChange={(value) => updateField("buyerEmail", value)}
                  required
                />
                <Field
                  id="reserve-phone"
                  label="Phone"
                  name="buyerPhone"
                  type="tel"
                  value={details.buyerPhone}
                  error={fieldErrors.buyerPhone?.[0]}
                  onChange={(value) => updateField("buyerPhone", value)}
                  required
                />
                <Field
                  id="reserve-viewing-date"
                  label="Preferred viewing date (optional)"
                  name="viewingDate"
                  type="date"
                  value={details.viewingDate}
                  error={fieldErrors.viewingDate?.[0]}
                  onChange={(value) => updateField("viewingDate", value)}
                />
              </div>

              <Button type="submit" variant="primary" className="w-fit">
                Continue to deposit
              </Button>
            </section>
          ) : (
            <section aria-labelledby="reserve-payment-heading" className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <h2 id="reserve-payment-heading" className="font-heading text-h2 lg:text-h2-lg">
                  Deposit and payment
                </h2>
                <p className="font-body text-body text-slate">
                  Deposit and payment details are optional. The team will confirm arrangements with you.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="reserve-deposit"
                  label="Deposit amount (optional)"
                  name="depositAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={details.depositAmount}
                  error={fieldErrors.depositAmount?.[0]}
                  onChange={(value) => updateField("depositAmount", value)}
                />
                <div className="flex flex-col gap-2">
                  <label htmlFor="reserve-payment-method" className={LABEL_CLASSES}>
                    Payment method (optional)
                  </label>
                  <select
                    id="reserve-payment-method"
                    name="paymentMethod"
                    value={details.paymentMethod}
                    onChange={(event) => updateField("paymentMethod", event.target.value)}
                    aria-invalid={Boolean(fieldErrors.paymentMethod?.[0])}
                    aria-describedby={
                      fieldErrors.paymentMethod?.[0] ? "reserve-payment-method-error" : undefined
                    }
                    className={INPUT_CLASSES}
                  >
                    <option value="">Choose a payment method</option>
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="cash">Cash</option>
                    <option value="mobile_money">Mobile money</option>
                  </select>
                  <FieldError
                    id="reserve-payment-method-error"
                    message={fieldErrors.paymentMethod?.[0]}
                  />
                </div>
                <Field
                  id="reserve-payment-reference"
                  label="Payment reference (optional)"
                  name="paymentReference"
                  value={details.paymentReference}
                  error={fieldErrors.paymentReference?.[0]}
                  onChange={(value) => updateField("paymentReference", value)}
                />
              </div>

              <label
                htmlFor="reserve-consent"
                className="flex min-h-11 cursor-pointer items-start gap-3 font-body text-small text-slate"
              >
                <input
                  id="reserve-consent"
                  name="consent"
                  type="checkbox"
                  checked={details.consent}
                  onChange={(event) => updateField("consent", event.target.checked)}
                  required
                  aria-invalid={Boolean(fieldErrors.consent?.[0])}
                  aria-describedby={fieldErrors.consent?.[0] ? "reserve-consent-error" : undefined}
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
              <FieldError id="reserve-consent-error" message={fieldErrors.consent?.[0]} />

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep(1)}
                  disabled={pending}
                >
                  Back to details
                </Button>
                <Button type="submit" variant="primary" disabled={!details.consent || pending}>
                  {pending ? "Submitting…" : "Submit reservation"}
                </Button>
              </div>
            </section>
          )}
        </form>
      )}
    </div>
  );
}

type FieldProps = {
  id: string;
  label: string;
  name: keyof ReservationDetails;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  min?: string;
  step?: string;
  error?: string;
  required?: boolean;
};

function Field({
  id,
  label,
  name,
  value,
  onChange,
  type = "text",
  min,
  step,
  error,
  required = false,
}: FieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL_CLASSES}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        min={min}
        step={step}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={INPUT_CLASSES}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="font-body text-small text-danger">
      {message}
    </p>
  ) : null;
}
