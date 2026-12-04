import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { EnquiriesListTable } from "@/features/admin/components/enquiries-list-table";
import { EnquiriesRequestDrawer } from "@/features/admin/components/enquiries-request-drawer";
import { EnquiriesRequestsTable } from "@/features/admin/components/enquiries-requests-table";
import { EnquiriesTabs } from "@/features/admin/components/enquiries-tabs";
import { getAllEnquiries, type AdminEnquiryRow } from "@/features/admin/queries";
import type { StatusTone } from "@/features/admin/mocks";
import { requireStaff } from '../_auth';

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
// (docs/design/admin-enquiries.json). The Enquiries tab reads the paginated
// admin query. The KPI strip and toolbar are omitted because their counts and
// filter options are still SAMPLE data.
// The Reservations and Vehicle Requests tabs have no backend contract yet:
// reservations render an honest empty table (Phase 8b precedent — SAMPLE
// rows would contradict the live screen) and the requests table keeps its
// labelled SAMPLE mock until its selection contract lands.

const ENQUIRY_PRESENTATION: Record<
  AdminEnquiryRow["status"],
  { label: string; tone: StatusTone }
> = {
  NEW: { label: "New", tone: "info" },
  CONTACTED: { label: "Contacted", tone: "muted" },
  RESOLVED: { label: "Resolved", tone: "success" },
  ARCHIVED: { label: "Archived", tone: "muted" },
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function toEnquiryDisplayRow(row: AdminEnquiryRow) {
  const status = ENQUIRY_PRESENTATION[row.status];
  return {
    id: row.id,
    initials: initials(row.name),
    name: row.name,
    email: row.email,
    phone: row.phone,
    heading: row.vehicle
      ? `${row.vehicle.year} ${row.vehicle.make} ${row.vehicle.model}`
      : "General enquiry",
    detail: row.message,
    date: new Date(row.createdAt).toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    status: status.label,
    tone: status.tone,
  };
}

export default async function AdminEnquiriesPage() {
  await requireStaff();

  const data = await getAllEnquiries(1, 50);
  const enquiryRows = data.items.map(toEnquiryDisplayRow);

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
          </div>
        </div>

        <EnquiriesTabs
          panels={{
            enquiries: (
              <EnquiriesListTable
                rows={enquiryRows}
                headingColumnLabel="Subject"
              />
            ),
            reservations: (
              <EnquiriesListTable
                rows={[]}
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
