import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { buttonVariants } from "@/components/ui/button";
import { ViewingsCalendar, type ViewingDay } from "@/features/admin/components/viewings-calendar";
import { ViewingsDrawer } from "@/features/admin/components/viewings-drawer";
import { ViewingsToolbar } from "@/features/admin/components/viewings-toolbar";
import { getViewingsAgenda, getViewingsStats } from "@/features/viewings/queries";
import { requireStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Viewings Calendar",
  description: "Viewings and test-drive scheduling for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen I — Viewings Calendar. Server Component
// with the shared admin shell (custom top-bar title and the Add Booking
// action); agenda and stats come from the live bookings table via
// src/features/viewings/queries.ts (staff-checked per AGENTS.md Section 8).
// The grid shows the current Nairobi (EAT) Mon–Sun week — range navigation
// and drawer selection are not wired yet (presentational).

const EAT_DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

// Display formatting only (frontend-owned): the week window, day strip and
// range label are derived from the same EAT "today" the queries cover so the
// grid never highlights the wrong column as today.
function eatWeek(now: Date): {
  start: Date;
  end: Date;
  days: ViewingDay[];
  rangeLabel: string;
} {
  const todayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const today = new Date(`${todayKey}T12:00:00.000+03:00`);
  const mondayOffset = (today.getDay() + 6) % 7; // getDay: Sun = 0
  const monday = new Date(today.getTime() - mondayOffset * 86400000);

  const days: ViewingDay[] = EAT_DAY_ORDER.map((key, index) => {
    const date = new Date(monday.getTime() + index * 86400000);
    return {
      key,
      label: date.getTime() === today.getTime() ? 'Today' : key.charAt(0).toUpperCase() + key.slice(1),
      num: String(date.getDate()).padStart(2, '0'),
      today: date.getTime() === today.getTime(),
    };
  });

  const dayLabel = (date: Date) =>
    date.toLocaleDateString('en-US', {
      timeZone: 'Africa/Nairobi',
      month: 'short',
      day: '2-digit',
    });
  const sunday = new Date(monday.getTime() + 6 * 86400000);
  const year = sunday.toLocaleDateString('en-GB', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
  });

  const dayKey = (date: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);

  return {
    start: new Date(`${dayKey(monday)}T00:00:00.000+03:00`), // Monday 00:00 EAT
    end: new Date(`${dayKey(sunday)}T23:59:59.999+03:00`), // Sunday 23:59 EAT
    days,
    rangeLabel: `${dayLabel(monday)} – ${dayLabel(sunday)}, ${year}`,
  };
}

export default async function AdminViewingsPage() {
  await requireStaff();

  const week = eatWeek(new Date());
  const [events, stats] = await Promise.all([
    getViewingsAgenda(week.start, week.end),
    getViewingsStats(week.start, week.end),
  ]);

  return (
    <AdminShell
      current="/admin/viewings"
      topBarTitle="Viewings & Test Drives Calendar"
      action={
        <button
          type="button"
          className={buttonVariants({ variant: "accent" })}
        >
          <Plus aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
          Add Booking
        </button>
      }
    >
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate">
        <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">Sales</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Viewings &amp; Test Drives Calendar</span>
      </nav>

      <ViewingsToolbar stats={stats} rangeLabel={week.rangeLabel} />

      <div className="grid grid-cols-1 gap-8 pb-14 sm:pb-18 lg:pb-24 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <ViewingsCalendar events={events} days={week.days} rangeLabel={week.rangeLabel} />
        </div>
        <div className="xl:col-span-4">
          <ViewingsDrawer />
        </div>
      </div>
    </AdminShell>
  );
}
