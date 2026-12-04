import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { ViewingsList } from "@/features/admin/components/viewings-list";
import { getAllBookings } from "@/features/admin/queries";
import { requireStaff } from "../_auth";

export const metadata: Metadata = {
  title: "Viewings & Test Drives",
  description: "View and filter scheduled viewings and test drives for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

const DATE_PARAM_SCHEMA = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  });

const DATE_INPUT_CLASSES =
  "h-11 rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function parseDateParam(value: string | string[] | undefined) {
  if (value === undefined) return { date: undefined, invalid: false };

  const parsed = DATE_PARAM_SCHEMA.safeParse(value);
  return {
    date: parsed.success ? parsed.data : undefined,
    invalid: !parsed.success,
  };
}

export default async function AdminViewingsPage({
  searchParams,
}: Readonly<{
  searchParams: Record<string, string | string[] | undefined>;
}>) {
  await requireStaff();

  const bookings = await getAllBookings(1, 50);
  const startParam = parseDateParam(searchParams.startDate);
  const endParam = parseDateParam(searchParams.endDate);
  const reversedRange =
    startParam.date !== undefined &&
    endParam.date !== undefined &&
    startParam.date > endParam.date;
  const invalidDateFilter =
    startParam.invalid || endParam.invalid || reversedRange;

  // Date-only inputs are interpreted as Nairobi calendar days.
  const start = startParam.date
    ? new Date(`${startParam.date}T00:00:00.000+03:00`)
    : undefined;
  const end = endParam.date
    ? new Date(`${endParam.date}T23:59:59.999+03:00`)
    : undefined;
  const visibleBookings = invalidDateFilter
    ? []
    : bookings.items.filter((booking) => {
        const date = new Date(booking.date);
        return (
          (!start || date >= start) &&
          (!end || date <= end)
        );
      });

  return (
    <AdminShell current="/admin/viewings" topBarTitle="Viewings & Test Drives">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate"
      >
        <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">Sales</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">Viewings &amp; Test Drives</span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <h1 className="font-heading text-h1 lg:text-h1-lg">
            Viewings &amp; Test Drives
          </h1>
          <p className="mt-2 max-w-3xl font-body text-body text-slate">
            Review scheduled vehicle inspections and test drives.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="inline-flex min-h-11 items-center rounded-sm border border-stone bg-white px-4 font-body text-small font-medium text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Availability settings
        </Link>
      </div>

      <form
        action="/admin/viewings"
        method="get"
        className="mb-6 flex flex-wrap items-end gap-4 rounded-md border border-stone bg-white p-4"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="viewings-start-date" className="font-body text-small font-medium text-ink">
            Start Date
          </label>
          <input
            id="viewings-start-date"
            name="startDate"
            type="date"
            defaultValue={startParam.date ?? ""}
            className={DATE_INPUT_CLASSES}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="viewings-end-date" className="font-body text-small font-medium text-ink">
            End Date
          </label>
          <input
            id="viewings-end-date"
            name="endDate"
            type="date"
            defaultValue={endParam.date ?? ""}
            className={DATE_INPUT_CLASSES}
          />
        </div>
        <button
          type="submit"
          className="min-h-11 rounded-sm bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Filter
        </button>
        <Link
          href="/admin/viewings"
          className="inline-flex min-h-11 items-center rounded-sm border border-stone px-4 font-body text-small font-medium text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Clear
        </Link>
      </form>

      {invalidDateFilter ? (
        <p role="alert" className="mb-4 rounded-md border border-danger bg-white p-4 font-body text-small text-danger">
          {reversedRange
            ? "Choose a start date on or before the end date."
            : "Enter valid start and end dates."}
        </p>
      ) : null}

      <ViewingsList
        bookings={visibleBookings}
        emptyMessage={
          invalidDateFilter
            ? "Correct the date filter to view bookings."
            : bookings.items.length === 0
              ? "No bookings have been recorded."
              : "No bookings match the selected date range."
        }
      />
    </AdminShell>
  );
}
