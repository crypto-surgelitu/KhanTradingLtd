"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Banknote, CheckCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { recordPayment } from "@/features/deals/actions";

// DESIGN.md Section 8 Admin Screen H — "Record Payment" inline form, toggled
// by the header action (deal-header-actions.tsx links ?record=payment and the
// detail page renders this panel). Submits recordPayment(dealId, amount)
// (features/deals/actions.ts): increments deposit and decrements balance
// atomically, and rejects amounts above the outstanding balance with a field
// error. The amount input is text + inputMode decimal so thousands separators
// work; they are stripped before the number parse (the action's schema does
// the same server-side). Typed errors map `error.message` to the banner and
// `error.fieldErrors` inline (Phase B1 pattern); success refreshes the
// server-rendered detail. Field classes are the admin ones from
// add-vehicle-form.tsx.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

type FieldErrors = Record<string, string[]>;

export function RecordPaymentForm({
  dealId,
  balanceLabel,
}: {
  dealId: string;
  balanceLabel: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const cleaned = String(data.get("amount") ?? "").replace(/[,\s]/g, "");

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await recordPayment(dealId, Number(cleaned));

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
      setFormError("The payment could not be recorded. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="record-payment-heading"
      className="rounded-md border border-stone bg-white p-6 shadow-sm"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-4">
        <div className="flex items-center gap-2">
          <Banknote aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
          <h2 id="record-payment-heading" className="font-heading text-h3 text-ink lg:text-h3-lg">
            Record Payment
          </h2>
        </div>
        <Link
          href={`/admin/deals/${dealId}`}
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
              Payment recorded.
            </p>
            <Link
              href={`/admin/deals/${dealId}`}
              className="font-body text-small text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
            >
              Back to the deal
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
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="payment-amount" className={labelClasses}>
                Amount (KSh)
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <input
                id="payment-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                required
                placeholder="0"
                aria-invalid={fieldErrors.amount?.length ? true : undefined}
                aria-describedby={
                  fieldErrors.amount?.length ? "payment-amount-error" : "payment-amount-hint"
                }
                className={
                  fieldErrors.amount?.length
                    ? `${inputClasses} border-danger`
                    : inputClasses
                }
              />
              <p id="payment-amount-hint" className="font-body text-caption text-mist">
                Outstanding balance: {balanceLabel}. Deposits update the balance
                immediately.
              </p>
              {fieldErrors.amount?.map((message, index) => (
                <p
                  key={`payment-amount-error-${index}`}
                  id={index === 0 ? "payment-amount-error" : `payment-amount-error-${index}`}
                  className="mt-2 font-body text-small text-danger"
                >
                  {message}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone pt-6">
            <button
              type="submit"
              disabled={pending}
              className={buttonVariants({ variant: "primary" })}
            >
              {pending ? "Saving..." : "Record payment"}
            </button>
            <Link
              href={`/admin/deals/${dealId}`}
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
