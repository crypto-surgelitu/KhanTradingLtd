import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { CustomersTable } from "@/features/admin/components/customers-table";
import { CustomersToolbar } from "@/features/admin/components/customers-toolbar";
import { AddCustomerForm } from "@/features/customers/components/add-customer-form";
import { getCustomerStats, getCustomersDirectory } from "@/features/customers/queries";
import { requireStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Customers",
  description: "Customer directory and VIP CRM for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen J — Customers (list). Server Component
// with the shared admin shell; rows and stats come from the live DB via
// src/features/customers/queries.ts (staff-checked per AGENTS.md Section 8).
// The toolbar's "Add Customer" action links ?add=customer, which renders the
// AddCustomerForm panel here (Phase B1 — wired to createCustomer). Filters
// and search stay presentational (docs/TASKS.md).

export default async function AdminCustomersPage({
  searchParams,
}: Readonly<{ searchParams: { [key: string]: string | string[] | undefined } }>) {
  await requireStaff();

  const [stats, directory] = await Promise.all([
    getCustomerStats(),
    getCustomersDirectory(),
  ]);

  const showForm = searchParams.add === "customer";

  return (
    <AdminShell current="/staff/customers" topBarTitle="Customers Directory">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate">
        <Link href="/staff/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">Sales</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Customers Directory</span>
      </nav>

      <CustomersToolbar stats={stats} />
      {showForm ? <AddCustomerForm /> : null}
      <CustomersTable
        rows={directory.items}
        total={directory.total}
        page={directory.page}
        limit={directory.limit}
        pageCount={directory.pageCount}
      />
    </AdminShell>
  );
}
