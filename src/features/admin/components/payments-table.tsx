import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/format";
import type { AdminPaymentRow } from "@/features/admin/queries";

function PaymentDetails({ payment }: { payment: AdminPaymentRow }) {
  return (
    <>
      <Link
        href={`/staff/payments/${payment.id}`}
        aria-label={`View payment ${payment.id.slice(-6).toUpperCase()}`}
        className="inline-flex flex-col rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="font-heading text-small font-semibold text-ink" title={payment.id}>
          Payment {payment.id.slice(-6).toUpperCase()}
        </span>
        <span className="mt-0.5 font-body text-caption text-slate">
          {formatDate(payment.createdAt)}
        </span>
      </Link>
    </>
  );
}

function DealDetails({ payment }: { payment: AdminPaymentRow }) {
  return (
    <>
      <Link
        href={`/staff/deals/${payment.dealId}`}
        className="font-body text-small font-medium text-champagne-dark transition-colors hover:text-ink"
      >
        {payment.deal.reference ?? "Open deal"}
      </Link>
      <p className="mt-0.5 font-body text-caption text-slate">
        Stage: {payment.deal.stage}
      </p>
    </>
  );
}

export function PaymentsTable({ payments }: { payments: AdminPaymentRow[] }) {
  if (payments.length === 0) {
    return (
      <div className="rounded-md border border-stone bg-white p-6 font-body text-small text-slate shadow-sm">
        No payment records found.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-stone bg-white shadow-sm">
      <div className="hidden overflow-x-auto md:block">
        <table aria-label="Payment records" className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-ivory font-body text-eyebrow uppercase text-slate">
              <th scope="col" className="px-6 py-3.5">Payment &amp; Date</th>
              <th scope="col" className="px-4 py-3.5">Deal</th>
              <th scope="col" className="px-4 py-3.5">Method &amp; Reference</th>
              <th scope="col" className="px-4 py-3.5">Note</th>
              <th scope="col" className="px-6 py-3.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone font-body text-small">
            {payments.map((payment) => (
              <tr key={payment.id} className="transition-colors hover:bg-ivory">
                <th scope="row" className="px-6 py-4 text-left font-normal">
                  <PaymentDetails payment={payment} />
                </th>
                <td className="px-4 py-4">
                  <DealDetails payment={payment} />
                </td>
                <td className="px-4 py-4">
                  <p className="font-medium text-ink">{payment.method}</p>
                  <p className="mt-0.5 font-body text-caption text-slate">
                    {payment.reference ?? "—"}
                  </p>
                </td>
                <td className="max-w-xs px-4 py-4 font-body text-small text-slate">
                  {payment.note ?? "—"}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right font-heading text-price tabular-nums text-ink">
                  {formatCurrency(payment.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col divide-y divide-stone md:hidden">
        {payments.map((payment) => (
          <li key={payment.id} className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <PaymentDetails payment={payment} />
              <p className="shrink-0 font-heading text-small font-semibold tabular-nums text-ink">
                {formatCurrency(payment.amount)}
              </p>
            </div>
            <div>
              <DealDetails payment={payment} />
            </div>
            <div className="font-body text-small text-ink">
              <p>{payment.method}</p>
              <p className="font-body text-caption text-slate">
                Reference: {payment.reference ?? "—"}
              </p>
              {payment.note ? (
                <p className="mt-1 text-slate">{payment.note}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
