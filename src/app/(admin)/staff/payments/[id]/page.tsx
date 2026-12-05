import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { PaymentApproval } from "@/features/admin/components/payment-approval";
import { getPayments } from "@/features/admin/queries";
import { getDealById } from "@/features/deals/queries";
import { formatCurrency, formatDate } from "@/lib/format";
import { requireFinanceStaff } from "../../_auth";

export const metadata: Metadata = {
  title: "Payment Detail",
  description: "Payment record details for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

export default async function AdminPaymentDetailPage({
  params,
}: Readonly<{ params: { id: string } }>) {
  await requireFinanceStaff();

  const payments = await getPayments(1, 20);
  const payment = payments.items.find((item) => item.id === params.id);
  if (!payment) notFound();

  const deal = await getDealById(payment.dealId);

  return (
    <AdminShell current="/staff/payments" topBarTitle="Payment Detail">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate">
        <Link href="/staff/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <Link href="/staff/payments" className="transition-colors hover:text-ink">
          Payments
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Payment {payment.id.slice(-6).toUpperCase()}</span>
      </nav>

      <Link
        href="/staff/payments"
        className="mb-6 inline-flex min-h-11 items-center gap-2 font-body text-small font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
      >
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Back to Payments
      </Link>

      <section aria-labelledby="payment-detail-heading" className="mb-14 rounded-md border border-stone bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-stone pb-6">
          <div>
            <h1 id="payment-detail-heading" className="font-heading text-h2 text-ink lg:text-h2-lg">
              Payment {payment.id.slice(-6).toUpperCase()}
            </h1>
            <p className="mt-2 font-body text-small text-slate">
              Recorded {formatDate(payment.createdAt)}
            </p>
          </div>
          <PaymentApproval paymentId={payment.id} status={payment.status} />
        </div>

        <dl className="grid gap-6 pt-6 sm:grid-cols-2">
          <div>
            <dt className="font-body text-caption font-medium uppercase text-slate">Amount</dt>
            <dd className="mt-1 font-heading text-price text-ink">{formatCurrency(payment.amount)}</dd>
          </div>
          <div>
            <dt className="font-body text-caption font-medium uppercase text-slate">Method</dt>
            <dd className="mt-1 font-body text-small text-ink">{payment.method}</dd>
          </div>
          <div>
            <dt className="font-body text-caption font-medium uppercase text-slate">Reference</dt>
            <dd className="mt-1 font-body text-small text-ink">{payment.reference ?? "—"}</dd>
          </div>
          <div>
            <dt className="font-body text-caption font-medium uppercase text-slate">Deal</dt>
            <dd className="mt-1 font-body text-small text-ink">
              <Link
                href={`/staff/deals/${payment.dealId}`}
                className="underline decoration-champagne decoration-1 underline-offset-4 hover:text-champagne-dark"
              >
                {payment.deal.reference ?? payment.deal.id}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="font-body text-caption font-medium uppercase text-slate">Customer</dt>
            <dd className="mt-1 font-body text-small text-ink">{deal?.customer.name ?? "Not available"}</dd>
          </div>
          {payment.note ? (
            <div className="sm:col-span-2">
              <dt className="font-body text-caption font-medium uppercase text-slate">Note</dt>
              <dd className="mt-1 whitespace-pre-wrap font-body text-small text-ink">{payment.note}</dd>
            </div>
          ) : null}
        </dl>
      </section>
    </AdminShell>
  );
}
