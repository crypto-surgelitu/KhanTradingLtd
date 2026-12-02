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
import {
  getArrivingSoon,
  getDashboardStats,
  getRecentEnquiries,
  getRecentVehicles,
  getTodayViewings,
} from "@/features/admin/queries";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Dealership operations overview for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen B — Dashboard. Server Component with the
// shared admin shell; all data comes from the admin queries in
// src/features/admin/queries.ts (staff-checked per AGENTS.md Section 8).

export default async function AdminDashboardPage() {
  await requireStaff();

  // Display formatting only (frontend-owned); no backend counterpart.
  const dateLabel = new Date().toLocaleDateString('en-KE', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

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
        <DashboardToolbar dateLabel={dateLabel} />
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
