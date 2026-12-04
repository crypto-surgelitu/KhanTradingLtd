import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { PaymentsTable } from "@/features/admin/components/payments-table";
import { getPayments } from "@/features/admin/queries";
import { requireFinanceStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Payments & Receipts",
  description:
    "Incoming client settlements, banking disbursements, reserve deposits and verified receipts for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// Payments are loaded from the finance-role-guarded query. Fields not present
// in the current payment contract (such as receipt status) are not displayed.

export default async function AdminPaymentsPage() {
  await requireFinanceStaff();
  const data = await getPayments(1, 20);

  return (
    <AdminShell current="/admin/payments">
      <div className="flex flex-col gap-2 pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 font-body text-small text-slate"
        >
          <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
            Admin
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span>Finance</span>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span className="font-medium text-ink">Payments &amp; Receipts</span>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
          <div>
            <h1 className="font-heading text-h1 lg:text-h1-lg">Payments &amp; Receipts</h1>
            <p className="mt-1 max-w-2xl font-body text-small text-slate">
              Review recorded payments and their linked deals.
            </p>
          </div>
        </div>
      </div>

      <section aria-label="Payments list" className="flex flex-col gap-4 pb-14 sm:pb-18 lg:pb-24">
        <PaymentsTable payments={data.items} />
      </section>
    </AdminShell>
  );
}
