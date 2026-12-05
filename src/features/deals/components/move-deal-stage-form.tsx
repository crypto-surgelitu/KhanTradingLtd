"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle, ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { moveDealStage } from "@/features/deals/actions";
import { DEAL_STAGES } from "@/features/deals/schemas";

// DESIGN.md Section 8 Admin Screen H — "Move to next Stage" stage-change
// form (the Section 8 confirm step: target stage + optional note), toggled by
// the header action (deal-header-actions.tsx links ?move=stage and the detail
// page renders this panel). Submits moveDealStage(dealId, stage, note)
// (features/deals/actions.ts) — the note is validated but not persisted yet
// (no stage-note column; docs/TASKS.md) and is still passed so callers do not
// change when the schema lands. Typed errors map `error.message` to the
// banner and `error.fieldErrors` inline (Phase B1 pattern); success refreshes
// the server-rendered detail. Field classes are the admin ones from
// add-vehicle-form.tsx.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

type FieldErrors = Record<string, string[]>;

// Schema fields rendered inline; anything else (the record id) surfaces in
// the banner so no message is lost.
const INLINE_FIELDS = ["stage", "note"];

// Display labels only — option values are the exact DEAL_STAGES enums the
// schema takes (titles match the pipeline board, DESIGN.md Section 7.1).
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

export function MoveDealStageForm({
  dealId,
  currentStage,
}: {
  dealId: string;
  currentStage: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [done, setDone] = useState(false);

  const extraMessages = Object.entries(fieldErrors)
    .filter(([key]) => !INLINE_FIELDS.includes(key))
    .flatMap(([, messages]) => messages)
    .filter((message) => message !== formError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const stage = String(data.get("stage") ?? "");
    const note = String(data.get("note") ?? "").trim();

    if (!window.confirm(`Update this deal to ${stage.replaceAll("_", " ")}?`)) {
      return;
    }

    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await moveDealStage(
        dealId,
        stage,
        note || undefined,
      );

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
      setFormError("The stage could not be updated. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="move-stage-heading"
      className="rounded-md border border-stone bg-white p-6 shadow-sm"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-4">
        <div className="flex items-center gap-2">
          <ArrowRight aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
          <h2 id="move-stage-heading" className="font-heading text-h3 text-ink lg:text-h3-lg">
            Move to Next Stage
          </h2>
        </div>
        <Link
          href={`/staff/deals/${dealId}`}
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
              Stage updated.
            </p>
            <Link
              href={`/staff/deals/${dealId}`}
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
              <label htmlFor="move-stage" className={labelClasses}>
                Stage
                <span aria-hidden="true" className="text-danger"> *</span>
              </label>
              <div className="relative">
                <select
                  id="move-stage"
                  name="stage"
                  defaultValue={currentStage}
                  aria-invalid={fieldErrors.stage?.length ? true : undefined}
                  aria-describedby={fieldErrors.stage?.length ? "move-stage-error" : undefined}
                  className={`${
                    fieldErrors.stage?.length ? `${inputClasses} border-danger` : inputClasses
                  } appearance-none pr-10`}
                >
                  {DEAL_STAGES.map((value) => (
                    <option key={value} value={value}>
                      {STAGE_LABELS[value]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                  strokeWidth={1.5}
                />
              </div>
              {renderFieldErrors(fieldErrors.stage, "move-stage-error")}
            </div>

            <div className="flex flex-col gap-2 lg:col-span-2">
              <label htmlFor="move-note" className={labelClasses}>
                Note (optional)
              </label>
              <textarea
                id="move-note"
                name="note"
                rows={3}
                maxLength={1000}
                placeholder="Add a note for the team"
                aria-invalid={fieldErrors.note?.length ? true : undefined}
                aria-describedby={fieldErrors.note?.length ? "move-note-error" : undefined}
                className={`w-full rounded-sm border border-stone bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink${
                  fieldErrors.note?.length ? " border-danger" : ""
                }`}
              />
              {renderFieldErrors(fieldErrors.note, "move-note-error")}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone pt-6">
            <button
              type="submit"
              disabled={pending}
              className={buttonVariants({ variant: "primary" })}
            >
              {pending ? "Saving..." : "Move stage"}
            </button>
            <Link
              href={`/staff/deals/${dealId}`}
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
