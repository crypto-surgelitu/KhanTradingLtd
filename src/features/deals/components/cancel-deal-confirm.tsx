"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cancelDeal } from "@/features/deals/actions";
import { useDialogFocus } from "@/hooks/use-dialog-focus";

// DESIGN.md Section 4 confirm dialog (the inventory-delete-dialog.tsx
// pattern): "Cancel Deal" from the deal header overflow opens this dialog
// (deal-header-actions.tsx links ?cancel=deal and the detail page renders
// it). Per the Phase B3 contract a cancelled deal is marked stage COMPLETED
// with the hold flag set — the data model has no cancelled stage yet
// (docs/TASKS.md) — so the dialog says so plainly. Typed errors map
// `error.message` to the B1 banner; success refreshes the detail and closes.

export function CancelDealConfirm({ dealId }: { dealId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const dealHref = `/staff/deals/${dealId}`;
  const dialogRef = useDialogFocus<HTMLDivElement>(true, () => router.push(dealHref));

  async function handleCancel() {
    if (pending) return;

    setPending(true);
    setFormError("");

    try {
      const result = await cancelDeal(dealId);

      if (!result.ok) {
        setFormError(result.error.message);
      } else {
        router.push(dealHref);
        router.refresh();
      }
    } catch {
      // The action maps its own failures to safe copy; a rejection here is a
      // transport failure.
      setFormError("The deal could not be cancelled. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <Link
        href={dealHref}
        aria-label="Close dialog"
        className="absolute inset-0 bg-ink/50"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-deal-dialog-title"
        tabIndex={-1}
        className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <XCircle aria-hidden="true" className="size-6 text-danger" strokeWidth={1.5} />
            <p className="font-body text-eyebrow uppercase text-danger">
              Cancel Deal
            </p>
          </div>
          <Link
            href={dealHref}
            aria-label="Close"
            className="flex size-11 items-center justify-center rounded-full text-slate transition-colors hover:text-ink"
          >
            <XCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </Link>
        </div>

        <h2 id="cancel-deal-dialog-title" className="pt-4 font-heading text-h3 lg:text-h3-lg">
          Cancel this deal?
        </h2>
        <p className="pt-2 font-body text-small text-slate">
          The deal is closed for the team. With the current data model a
          cancelled deal is marked as completed and put on hold, so it stays in
          the record history.
        </p>

        {formError ? (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-sm bg-danger/10 p-3">
            <AlertCircle
              aria-hidden="true"
              className="size-5 shrink-0 text-danger"
              strokeWidth={1.5}
            />
            <p className="font-body text-small text-danger">{formError}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href={dealHref} className={buttonVariants({ variant: "secondary" })}>
            Keep deal
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() => void handleCancel()}
            className={buttonVariants({ variant: "destructive" })}
          >
            <XCircle aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
            {pending ? "Cancelling..." : "Cancel deal"}
          </button>
        </div>
      </div>
    </div>
  );
}
