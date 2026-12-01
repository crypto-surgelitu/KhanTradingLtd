import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { PaymentsAlertBanner } from "@/features/admin/components/payments-alert-banner";
import { PaymentsComplianceStrip } from "@/features/admin/components/payments-compliance-strip";
import { PaymentsFilterBar } from "@/features/admin/components/payments-filter-bar";
import { PaymentsHeaderActions } from "@/features/admin/components/payments-header-actions";
import { PaymentsPagination } from "@/features/admin/components/payments-pagination";
import { PaymentsStats } from "@/features/admin/components/payments-stats";
import { PaymentsTable } from "@/features/admin/components/payments-table";
import { PaymentsToolbarTabs } from "@/features/admin/components/payments-toolbar-tabs";
import { requireFinanceStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Payments & Receipts",
  description:
    "Incoming client settlements, banking disbursements, reserve deposits and verified receipts for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen K — Payments and Receipts. Server Component
// with the shared admin shell: breadcrumb, the page header with its action
// row, the four summary cards, the unmatched-credits alert, the tabs and
// filter toolbar, the transactions table with pagination, and the
// reconciliation strip (docs/design/admin-payments.json). Data is the labelled
// SAMPLE mock in features/admin/components/payments-mocks.ts. Interactivity
// (date range, filters, pagination, record action) is isolated in small
// client leaves; the payments contract lands from the backend (docs/TASKS.md).

export default async function AdminPaymentsPage() {
  await requireFinanceStaff();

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
              Manage incoming client settlements, banking disbursements, reserve deposits, and
              verified legal tax receipts.
            </p>
          </div>
          <PaymentsHeaderActions />
        </div>
      </div>

      <PaymentsStats />

      <PaymentsAlertBanner />

      <section aria-label="Payments list" className="flex flex-col gap-4 pb-14 sm:pb-18 lg:pb-24">
        <div className="flex flex-col gap-4 rounded-md border border-stone bg-white p-4 shadow-sm">
          <PaymentsToolbarTabs />
          <PaymentsFilterBar />
        </div>

        <div className="flex flex-col gap-4">
          <PaymentsTable />
          <PaymentsPagination />
        </div>

        <PaymentsComplianceStrip />
      </section>
    </AdminShell>
  );
}
