"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { createShipment } from "@/features/admin/actions";

const inputClasses =
  "h-11 w-full rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const labelClasses = "font-body text-small font-medium text-ink";

type FieldErrors = Record<string, string[]>;

const textFields = [
  { name: "vehicleId", label: "Vehicle ID", required: true },
  { name: "status", label: "Status", required: true },
  { name: "origin", label: "Origin", required: false },
  { name: "destination", label: "Destination", required: false },
  { name: "vessel", label: "Vessel", required: false },
] as const;

function FieldError({ messages, id }: { messages?: string[]; id: string }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="font-body text-caption text-danger">
      {messages[0]}
    </p>
  );
}

export function ShipmentCreateDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const vehicleInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!open) return;
    vehicleInputRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, pending]);

  function closeDialog() {
    if (pending) return;
    setOpen(false);
    setFormError("");
    setFieldErrors({});
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const formData = new FormData(event.currentTarget);
    setPending(true);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await createShipment({
        vehicleId: String(formData.get("vehicleId") ?? ""),
        status: String(formData.get("status") ?? ""),
        origin: String(formData.get("origin") ?? ""),
        destination: String(formData.get("destination") ?? ""),
        vessel: String(formData.get("vessel") ?? ""),
        eta: String(formData.get("eta") ?? ""),
        note: String(formData.get("note") ?? ""),
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
        return;
      }

      formRef.current?.reset();
      setOpen(false);
      router.refresh();
    } catch {
      setFormError("Failed to create shipment. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-sm bg-ink px-5 font-body text-button text-white shadow-sm transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:h-10"
      >
        <Plus aria-hidden="true" className="size-5" strokeWidth={1.5} />
        + New Shipment
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            aria-label="Close new shipment dialog"
            onClick={closeDialog}
            disabled={pending}
            className="fixed inset-0 bg-ink/50"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shipment-create-title"
            className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-lg sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="shipment-create-title"
                  className="font-heading text-h2 text-ink"
                >
                  New Shipment
                </h2>
                <p className="mt-1 font-body text-small text-slate">
                  Enter the shipment details for an existing vehicle.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={closeDialog}
                disabled={pending}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </button>
            </div>

            <form
              ref={formRef}
              className="flex flex-col gap-5"
              noValidate
              onSubmit={handleSubmit}
            >
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-sm bg-danger/10 p-3"
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="size-5 shrink-0 text-danger"
                    strokeWidth={1.5}
                  />
                  <p className="font-body text-small text-danger">{formError}</p>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {textFields.map(({ name, label, required }) => {
                  const id = `shipment-${name}`;
                  const errorId = `${id}-error`;
                  const messages = fieldErrors[name];

                  return (
                    <div key={name} className="flex flex-col gap-2">
                      <label htmlFor={id} className={labelClasses}>
                        {label}
                        {name === "vehicleId" || name === "status" ? (
                          <span aria-hidden="true" className="text-danger">
                            {" "}*
                          </span>
                        ) : null}
                      </label>
                      <input
                        ref={name === "vehicleId" ? vehicleInputRef : undefined}
                        id={id}
                        name={name}
                        type="text"
                        required={required}
                        defaultValue={name === "status" ? "pending" : ""}
                        aria-invalid={messages?.length ? true : undefined}
                        aria-describedby={messages?.length ? errorId : undefined}
                        className={cn(
                          inputClasses,
                          messages?.length && "border-danger",
                        )}
                      />
                      <FieldError messages={messages} id={errorId} />
                    </div>
                  );
                })}

                <div className="flex flex-col gap-2">
                  <label htmlFor="shipment-eta" className={labelClasses}>
                    ETA
                  </label>
                  <input
                    id="shipment-eta"
                    name="eta"
                    type="date"
                    aria-invalid={fieldErrors.eta?.length ? true : undefined}
                    aria-describedby={
                      fieldErrors.eta?.length ? "shipment-eta-error" : undefined
                    }
                    className={cn(
                      inputClasses,
                      fieldErrors.eta?.length && "border-danger",
                    )}
                  />
                  <FieldError
                    messages={fieldErrors.eta}
                    id="shipment-eta-error"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="shipment-note" className={labelClasses}>
                  Note
                </label>
                <textarea
                  id="shipment-note"
                  name="note"
                  rows={3}
                  aria-invalid={fieldErrors.note?.length ? true : undefined}
                  aria-describedby={
                    fieldErrors.note?.length ? "shipment-note-error" : undefined
                  }
                  className={cn(
                    "w-full rounded-sm border border-stone bg-white px-3 py-2 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                    fieldErrors.note?.length && "border-danger",
                  )}
                />
                <FieldError
                  messages={fieldErrors.note}
                  id="shipment-note-error"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-stone pt-5">
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={pending}
                  className="min-h-11 rounded-sm border border-stone px-4 font-body text-button text-ink transition-colors hover:bg-stone/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="min-h-11 rounded-sm bg-ink px-5 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pending ? "Creating..." : "Create Shipment"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
