"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, PlusCircle, X } from "lucide-react";
import { createCostingItem } from "@/features/admin/actions";
import {
  CostingItemFields,
  type CostingFieldErrors,
} from "@/features/admin/components/costing-item-fields";

export function CostingAddItemDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<CostingFieldErrors>({});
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
      const result = await createCostingItem({
        vehicleId: String(formData.get("vehicleId") ?? ""),
        category: String(formData.get("category") ?? ""),
        description: String(formData.get("description") ?? ""),
        amount: String(formData.get("amount") ?? ""),
        paid: formData.get("paid") === "on",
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
      setFormError("Failed to add cost item. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-sm bg-ink px-6 font-body text-button text-white shadow-sm transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:h-12"
      >
        <PlusCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Add Cost Item
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            aria-label="Close add cost item dialog"
            onClick={closeDialog}
            disabled={pending}
            className="fixed inset-0 bg-ink/50"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="costing-add-item-title"
            className="relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6 shadow-lg sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="costing-add-item-title"
                  className="font-heading text-h2 text-ink"
                >
                  Add Cost Item
                </h2>
                <p className="mt-1 font-body text-small text-slate">
                  Record a cost against a vehicle.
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

              <CostingItemFields
                fieldErrors={fieldErrors}
                vehicleInputRef={vehicleInputRef}
              />

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={pending}
                  className="inline-flex h-11 items-center rounded-sm border border-stone bg-white px-5 font-body text-button text-ink transition-colors hover:bg-stone/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex h-11 items-center rounded-sm bg-ink px-5 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
                >
                  {pending ? "Saving…" : "Save Cost Item"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
