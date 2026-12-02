import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { DealsBoard } from "@/features/admin/components/deals-board";
import { DealsSummary } from "@/features/admin/components/deals-summary";
import { DealsToolbar } from "@/features/admin/components/deals-toolbar";
import { CreateDealForm } from "@/features/deals/components/create-deal-form";
import { getDealsPipeline, getDealsStats } from "@/features/deals/queries";
import { requireStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Deals Pipeline",
  description: "Vehicle deal pipeline board for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen G — Deals Pipeline. Server Component with
// the shared admin shell; board and summary data come from the live DB via
// src/features/deals/queries.ts (staff-checked per AGENTS.md Section 8). The
// toolbar's "New Deal" action links ?add=deal, which renders the
// CreateDealForm panel here (Phase B1 — wired to createDeal). The toolbar
// filters stay presentational (docs/TASKS.md).

export default async function AdminDealsPage({
  searchParams,
}: Readonly<{ searchParams: { [key: string]: string | string[] | undefined } }>) {
  await requireStaff();

  const [stats, columns] = await Promise.all([getDealsStats(), getDealsPipeline()]);

  const showForm = searchParams.add === "deal";

  return (
    <AdminShell current="/admin/deals">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate">
        <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">Sales</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Deals Pipeline</span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-h1 lg:text-h1-lg">Deals Pipeline</h1>
          <p className="max-w-3xl font-body text-body text-slate">
            Operational management of vehicle reservation, structured asset
            financing, KRA compliance, and scheduled handover lifecycles.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-success/10 px-2.5 py-1 font-body text-caption font-medium text-success">
          Live Sync Active
        </span>
      </div>

      <DealsSummary cards={stats} />
      <DealsToolbar />
      {showForm ? <CreateDealForm /> : null}
      <DealsBoard columns={columns} />
    </AdminShell>
  );
}
