"use client";

import { Fragment, useState } from "react";
import { ChevronDown, Mail, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminStatusPill } from "@/features/admin/components/admin-status-pill";
import type { StatusTone } from "@/features/admin/mocks";

// DESIGN.md Section 8 Admin Screen E — the Enquiries and Reservations tab
// tables (customer name, phone, vehicle or subject, message preview, date,
// status) with expandable row details. One of the small interactive leaves
// for this screen; rows arrive from the server page, which maps the live
// getEnquiriesList contract (email and message stay empty until that
// contract carries them — docs/TASKS.md NEEDS-BACKEND).

export type EnquiryDisplayRow = {
  id: string;
  initials: string;
  name: string;
  email: string;
  phone: string;
  heading: string;
  detail: string;
  date: string;
  status: string;
  tone: StatusTone;
};

type EnquiriesListTableProps = {
  rows: EnquiryDisplayRow[];
  headingColumnLabel: string;
};

const thClasses =
  "px-4 py-3 text-left font-body text-eyebrow uppercase text-slate";

export function EnquiriesListTable({ rows, headingColumnLabel }: EnquiriesListTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto rounded-md border border-stone bg-white shadow-sm">
      <table aria-label="Enquiries and reservations" className="w-max min-w-full text-left">
        <thead>
          <tr className="border-b border-stone bg-ivory">
            <th scope="col" className={thClasses}>
              Customer &amp; Contact
            </th>
            <th scope="col" className={thClasses}>
              {headingColumnLabel}
            </th>
            <th scope="col" className={thClasses}>
              Submitted
            </th>
            <th scope="col" className={thClasses}>
              Status
            </th>
            <th scope="col" className={cn(thClasses, "text-right")}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone font-body text-small">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center font-body text-small text-slate">
                No data yet.
              </td>
            </tr>
          ) : rows.map((row) => {
            const expanded = expandedId === row.id;
            return (
              <Fragment key={row.id}>
                <tr className="transition-colors hover:bg-ivory/60">
                <th scope="row" className="px-4 py-3.5 text-left align-top font-normal">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-champagne-tint font-body text-caption font-semibold text-champagne-dark"
                    >
                      {row.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{row.name}</p>
                      <p className="mt-0.5 font-body text-caption text-slate">{row.phone}</p>
                    </div>
                  </div>
                </th>
                <td className="max-w-xs px-4 py-3.5 align-top">
                  <p className="font-medium text-ink">{row.heading}</p>
                  <p className="mt-0.5 line-clamp-1 font-body text-caption text-slate">
                    {row.detail}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-top font-body text-caption text-slate">
                  {row.date}
                </td>
                <td className="px-4 py-3.5 align-top">
                  <AdminStatusPill label={row.status} tone={row.tone} />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`enquiries-row-${row.id}`}
                    aria-label={`${expanded ? "Hide" : "Show"} details for ${row.name}`}
                    onClick={() => setExpandedId(expanded ? null : row.id)}
                    className={cn(
                      "inline-flex size-11 items-center justify-center rounded-full border border-stone bg-white text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                      expanded && "border-ink",
                    )}
                  >
                    <ChevronDown
                      aria-hidden="true"
                      className={cn("size-5 transition-transform", expanded && "rotate-180")}
                      strokeWidth={1.5}
                    />
                  </button>
                </td>
                </tr>
                <tr hidden={!expanded}>
                  <td colSpan={5} id={`enquiries-row-${row.id}`} className="bg-ivory px-4 py-4">
                    <p className="max-w-2xl font-body text-small text-slate">{row.detail}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <a
                        href={`tel:${row.phone.replace(/\s/g, "")}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-small text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        <Phone aria-hidden="true" className="size-4" strokeWidth={1.5} />
                        Call
                      </a>
                      {row.email ? (
                        <a
                          href={`mailto:${row.email}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-small text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                          <Mail aria-hidden="true" className="size-4" strokeWidth={1.5} />
                          {row.email}
                        </a>
                      ) : null}
                    </div>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
