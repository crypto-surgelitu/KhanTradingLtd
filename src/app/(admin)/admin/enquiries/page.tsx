import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { EnquiriesKpiStrip } from "@/features/admin/components/enquiries-kpi-strip";
import { EnquiriesListTable } from "@/features/admin/components/enquiries-list-table";
import { EnquiriesRequestDrawer } from "@/features/admin/components/enquiries-request-drawer";
import { EnquiriesRequestsTable } from "@/features/admin/components/enquiries-requests-table";
import { EnquiriesTabs } from "@/features/admin/components/enquiries-tabs";
import { EnquiriesToolbar } from "@/features/admin/components/enquiries-toolbar";
import { requireStaff } from '../_auth';
import {
  enquiryListRows,
  reservationListRows,
} from "@/features/admin/components/enquiries-mocks";

export const metadata: Metadata = {
  title: "Enquiries & Vehicle Requests",
  description:
    "Showroom enquiries, reservation holds and vehicle sourcing requests for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen E — Enquiries and Reservations. Server
// component with the shared admin shell: breadcrumb + page header, the KPI
// strip, the Enquiries / Reservations / Vehicle Requests tab strip, the
// filter toolbar, the requests table and its sticky detail drawer
// (docs/design/admin-enquiries.json). Data is the labelled SAMPLE mock in
// features/admin/components/enquiries-mocks.ts; the server-side role guard
// and real queries land with the backend (docs/TASKS.md).

export default async function AdminEnquiriesPage() {
  await requireStaff();

  return (
    <AdminShell current="/admin/enquiries">
      <div className="flex flex-col gap-6 pb-8">
        <div className="flex flex-col gap-1">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 font-body text-caption text-mist"
          >
            <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
              Admin
            </Link>
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
            <span>Sales</span>
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
            <span className="font-medium text-ink">Enquiries &amp; Lead Management</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-h2 lg:text-h2-lg text-ink">
                Enquiries, Reservations &amp; Vehicle Sourcing
              </h1>
              <p className="mt-1 max-w-3xl font-body text-small text-slate">
                Manage incoming showroom inquiries, online reservation holds, and bespoke vehicle
                sourcing requests.
              </p>
            </div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-champagne/30 bg-champagne-tint px-3 py-1 font-body text-caption text-champagne-dark">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-champagne-dark motion-safe:animate-pulse" />
              KRA &amp; NTSA Live Sync Active
            </p>
          </div>
        </div>

        <EnquiriesKpiStrip />

        <EnquiriesTabs
          toolbar={<EnquiriesToolbar />}
          panels={{
            enquiries: (
              <EnquiriesListTable
                rows={enquiryListRows.map((row) => ({
                  id: row.id,
                  initials: row.initials,
                  name: row.name,
                  email: row.email,
                  phone: row.phone,
                  heading: row.subject,
                  detail: row.message,
                  date: row.date,
                  status: row.status,
                  tone: row.tone,
                }))}
                headingColumnLabel="Subject"
              />
            ),
            reservations: (
              <EnquiriesListTable
                rows={reservationListRows.map((row) => ({
                  id: row.id,
                  initials: row.initials,
                  name: row.name,
                  email: row.email,
                  phone: row.phone,
                  heading: row.vehicle,
                  detail: row.holdNote,
                  date: row.date,
                  status: row.status,
                  tone: row.tone,
                }))}
                headingColumnLabel="Vehicle & Hold"
              />
            ),
            requests: (
              <div className="flex flex-col items-start gap-6 2xl:flex-row">
                <div className="w-full min-w-0 2xl:flex-1">
                  <EnquiriesRequestsTable />
                </div>
                <EnquiriesRequestDrawer />
              </div>
            ),
          }}
        />
      </div>
    </AdminShell>
  );
}
