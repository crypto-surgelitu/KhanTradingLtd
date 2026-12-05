"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle } from "lucide-react";
import type { PaymentStatus } from "@prisma/client";
import { approvePayment } from "@/features/admin/actions";

const statusClasses: Record<PaymentStatus, string> = {
  PENDING_VERIFICATION: "bg-warning/10 text-warning",
  CONFIRMED: "bg-success/10 text-success",
  FAILED: "bg-danger/10 text-danger",
  REFUNDED: "bg-stone text-slate",
};

export function PaymentApproval({
  paymentId,
  status,
}: {
  paymentId: string;
  status: PaymentStatus;
}) {
  const router = useRouter();
  const [currentStatus, setCurrentStatus] = useState(status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleApprove() {
    if (pending) return;

    setPending(true);
    setError("");

    try {
      const result = await approvePayment({ paymentId });

      if (!result.ok) {
        setError(result.error.message);
        return;
      }

      setCurrentStatus("CONFIRMED");
      router.refresh();
    } catch {
      setError("The payment could not be approved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <span className={`inline-flex rounded-full px-3 py-1 font-body text-caption font-medium ${statusClasses[currentStatus]}`}>
        {currentStatus}
      </span>
      {currentStatus === "PENDING_VERIFICATION" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => void handleApprove()}
          className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {pending ? "Approving..." : "Approve Payment"}
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="flex items-center gap-2 font-body text-small text-danger">
          <AlertCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {error}
        </p>
      ) : null}
    </div>
  );
}
