import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/admin-shell";
import { ArrivingSoon } from "@/features/admin/components/arriving-soon";
import { DashboardStats } from "@/features/admin/components/dashboard-stats";
import { DashboardToolbar } from "@/features/admin/components/dashboard-toolbar";
import { RecentEnquiries } from "@/features/admin/components/recent-enquiries";
import { RecentVehicles } from "@/features/admin/components/recent-vehicles";
import { ReservationAlert } from "@/features/admin/components/reservation-alert";
import { TodayViewings } from "@/features/admin/components/today-viewings";
import { requireStaff } from '../_auth';
import { getDashboardStats, getRecentEnquiries, getTodayViewings } from "@/features/admin/queries";
// MOCK-BACKEND SWAP PENDING: getRecentVehicles / getArrivingSoon are not in
// src/features/admin/queries.ts yet (Phase 6a covers stats, enquiries,
// viewings and inventory only), so they stay on the Phase 3c queries until
// the backend delivers matching functions — see docs/TASKS.md.
import { dashboardDateLabel, getArrivingSoon, getRecentVehicles } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Dealership operations overview for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen B — Dashboard. Server Component with the
// shared admin shell; stats, enquiries and viewings come from the Phase 6a
// admin queries (src/features/admin/queries.ts), the remaining sections from
// the Phase 3c queries (src/lib/dashboard.ts) until their replacements land.

export default async function AdminDashboardPage() {
  await requireStaff();

  const [stats, enquiries, vehicles, viewings, arriving] = await Promise.all([
    getDashboardStats(),
    getRecentEnquiries(5),
    getRecentVehicles(4),
    getTodayViewings(),
    getArrivingSoon(3),
  ]);

  return (
    <AdminShell current="/admin/dashboard">
      <div className="flex flex-col gap-8 pb-12">
        <DashboardToolbar dateLabel={dashboardDateLabel()} />
        <ReservationAlert />
        <DashboardStats stats={stats} />
        <RecentEnquiries rows={enquiries} />
        <RecentVehicles vehicles={vehicles} />
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <TodayViewings rows={viewings} />
          <ArrivingSoon rows={arriving} />
        </div>
      </div>
    </AdminShell>
  );
}
