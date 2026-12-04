import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/admin-shell";
import { ArrivingSoon } from "@/features/admin/components/arriving-soon";
import { DashboardStats } from "@/features/admin/components/dashboard-stats";
import { DashboardDateRange } from "@/features/admin/components/dashboard-date-range";
import { RecentVehicles } from "@/features/admin/components/recent-vehicles";
import { ReservationAlert } from "@/features/admin/components/reservation-alert";
import { requireStaff } from '../_auth';
import {
  getArrivingSoon,
  getAllBookings,
  getAllEnquiries,
  getDashboardStats,
  getRecentVehicles,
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
    timeZone: 'Africa/Nairobi',
  });

  const [stats, enquiries, bookings, vehicles, arriving] = await Promise.all([
    getDashboardStats(),
    getAllEnquiries(1, 100),
    getAllBookings(1, 100),
    getRecentVehicles(4),
    getArrivingSoon(3),
  ]);

  return (
    <AdminShell current="/staff/dashboard">
      <div className="flex flex-col gap-8 pb-12">
        <DashboardDateRange
          dateLabel={dateLabel}
          enquiries={enquiries.items}
          bookings={bookings.items}
          alert={<ReservationAlert />}
          stats={<DashboardStats stats={stats} />}
          vehicles={<RecentVehicles vehicles={vehicles} />}
          arriving={<ArrivingSoon rows={arriving} />}
        />
      </div>
    </AdminShell>
  );
}
