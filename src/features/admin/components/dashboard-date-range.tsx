"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { DashboardToolbar, type DashboardRange } from "@/features/admin/components/dashboard-toolbar";
import { RecentEnquiries } from "@/features/admin/components/recent-enquiries";
import { TodayViewings } from "@/features/admin/components/today-viewings";
import type { AdminBookingRow, AdminEnquiryRow } from "@/features/admin/queries";
import type { EnquiryRow, StatusTone, ViewingRow } from "@/features/admin/mocks";

const ENQUIRY_PRESENTATION: Record<
  AdminEnquiryRow["status"],
  { label: string; tone: StatusTone }
> = {
  NEW: { label: "New", tone: "info" },
  CONTACTED: { label: "Contacted", tone: "muted" },
  RESOLVED: { label: "Resolved", tone: "success" },
  ARCHIVED: { label: "Archived", tone: "muted" },
};

const BOOKING_PRESENTATION: Record<
  AdminBookingRow["status"],
  { label: string; tone: StatusTone }
> = {
  CONFIRMED: { label: "Confirmed", tone: "success" },
  PENDING: { label: "Requested", tone: "warning" },
  COMPLETED: { label: "Completed", tone: "ink" },
  CANCELLED: { label: "Cancelled", tone: "muted" },
};

function dateBucket(value: string | Date, range: DashboardRange): string | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    ...(range === "today" ? { day: "2-digit" } : {}),
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = range === "today" ? part("day") : undefined;

  if (!year || !month || (range === "today" && !day)) return null;
  return range === "today" ? `${year}-${month}-${day}` : `${year}-${month}`;
}

function matchesRange(value: string, range: DashboardRange): boolean {
  return dateBucket(value, range) === dateBucket(new Date(), range);
}

function toEnquiryRow(row: AdminEnquiryRow): EnquiryRow {
  const status = ENQUIRY_PRESENTATION[row.status];

  return {
    initials: row.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join(""),
    name: row.name,
    vehicle: row.vehicle
      ? `${row.vehicle.year} ${row.vehicle.make} ${row.vehicle.model}`
      : "General enquiry",
    timeline: new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(row.createdAt)),
    note: row.phone,
    status: status.label,
    statusTone: status.tone,
    action: row.status === "NEW" ? "Convert" : "Follow-up",
  };
}

function toViewingRow(row: AdminBookingRow): ViewingRow {
  const status = BOOKING_PRESENTATION[row.status];

  return {
    time: new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(row.date)),
    title: `Viewing: ${row.vehicle.year} ${row.vehicle.make} ${row.vehicle.model}`,
    client: row.customerName,
    staff: "",
    note: row.notes ?? row.customerPhone,
    status: status.label,
    statusTone: status.tone,
  };
}

type DashboardDateRangeProps = {
  dateLabel: string;
  enquiries: AdminEnquiryRow[];
  bookings: AdminBookingRow[];
  alert: ReactNode;
  stats: ReactNode;
  vehicles: ReactNode;
  arriving: ReactNode;
};

export function DashboardDateRange({
  dateLabel,
  enquiries,
  bookings,
  alert,
  stats,
  vehicles,
  arriving,
}: DashboardDateRangeProps) {
  const [range, setRange] = useState<DashboardRange>("today");
  const visibleEnquiries = enquiries
    .filter((row) => matchesRange(row.createdAt, range))
    .slice(0, 5)
    .map(toEnquiryRow);
  const visibleBookings = bookings
    .filter((row) => matchesRange(row.date, range))
    .slice(0, 4)
    .map(toViewingRow);

  return (
    <>
      <DashboardToolbar
        dateLabel={dateLabel}
        range={range}
        onRangeChange={setRange}
      />
      {alert}
      {stats}
      <RecentEnquiries rows={visibleEnquiries} />
      {vehicles}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <TodayViewings
          rows={visibleBookings}
          title={range === "month" ? "This Month's Viewings" : "Today's Viewings"}
          emptyMessage={
            range === "month"
              ? "No viewings scheduled this month."
              : "No viewings scheduled today."
          }
        />
        {arriving}
      </div>
    </>
  );
}
