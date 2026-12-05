"use client";

import { Fragment, useState } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageCircle,
  MoreHorizontal,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EnquiriesRequestStatusPill } from "@/features/admin/components/enquiries-request-status-pill";
import {
  vehicleRequestRows,
  vehicleRequestTableFooter,
} from "@/features/admin/components/enquiries-mocks";

// DESIGN.md Section 8 Admin Screen E — the vehicle-requests table drawn in the
// approved export (docs/design/admin-enquiries.json), with expandable row
// details as one of the screen's small interactive leaves. SAMPLE rows only.

const thClasses = "px-4 py-3 text-left font-body text-eyebrow uppercase text-slate";

export function EnquiriesRequestsTable() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-md border border-stone bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table aria-label="Vehicle requests" className="w-max min-w-full text-left">
          <thead>
            <tr className="border-b border-stone bg-ivory">
              <th scope="col" className={thClasses}>
                Customer &amp; Contact
              </th>
              <th scope="col" className={thClasses}>
                Requested Vehicle &amp; Specs
              </th>
              <th scope="col" className={thClasses}>
                Budget (KSh)
              </th>
              <th scope="col" className={thClasses}>
                Must-Haves &amp; Note
              </th>
              <th scope="col" className={thClasses}>
                Status
              </th>
              <th scope="col" className={thClasses}>
                Submitted
              </th>
              <th scope="col" className={cn(thClasses, "text-right")}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone font-body text-small">
            {vehicleRequestRows.map((row) => {
              const expanded = expandedId === row.id;
              const dimmed = row.closed;
              return (
                <Fragment key={row.id}>
                  <tr
                    className={cn(
                      "transition-colors hover:bg-ivory/60",
                      row.selected && "bg-champagne-tint/30 hover:bg-champagne-tint/40",
                      dimmed && "opacity-80",
                    )}
                  >
                    <td
                      className={cn(
                        "px-4 py-3.5 align-top",
                        row.selected && "border-l-4 border-champagne",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-full font-body text-caption font-bold",
                            row.selected
                              ? "bg-champagne/20 text-champagne-dark"
                              : "bg-stone text-slate",
                            dimmed && "text-mist",
                          )}
                        >
                          {row.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5">
                            <span className={cn("font-semibold", dimmed ? "text-slate" : "text-ink")}>
                              {row.name}
                            </span>
                            {row.vip ? (
                              <span className="rounded-sm bg-ink px-1.5 py-0.5 font-body text-caption uppercase text-champagne">
                                VIP
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 font-body text-caption text-slate">
                            {row.verified ? (
                              <BadgeCheck
                                aria-label="Phone verified"
                                className="size-3.5 shrink-0 text-success"
                                strokeWidth={1.5}
                              />
                            ) : (
                              <Phone aria-hidden="true" className="size-3.5 shrink-0 text-mist" strokeWidth={1.5} />
                            )}
                            {row.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className={cn("font-medium", dimmed ? "text-slate" : "text-ink")}>
                        {row.vehicle}
                      </p>
                      <p className="mt-0.5 font-body text-caption text-slate">{row.vehicleSpec}</p>
                      <p className="mt-1 flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={cn("size-2.5 rounded-full border", row.swatch)}
                        />
                        <span className="font-body text-caption text-mist">{row.colourLabel}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p
                        className={cn(
                          "font-heading text-price tabular-nums",
                          dimmed ? "text-slate" : "text-ink",
                        )}
                      >
                        {row.budget}
                      </p>
                      <p className="font-body text-caption text-slate">{row.funding}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 align-top">
                      <p
                        className={cn(
                          "line-clamp-1 font-body text-caption",
                          dimmed ? "text-mist" : "text-slate",
                        )}
                      >
                        {row.note}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-1">
                        {row.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-sm bg-ivory px-1.5 py-0.5 font-body text-caption text-ink"
                          >
                            {tag}
                          </span>
                        ))}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <EnquiriesRequestStatusPill
                        label={row.status}
                        tone={row.tone}
                        pulse={row.selected && row.tone === "info"}
                      />
                      <span className="mt-1 block font-body text-caption text-mist">
                        {row.statusNote}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-top font-body text-caption text-slate">
                      {row.date}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                      <div className="flex items-center justify-end gap-1">
                        <a
                          href={`https://wa.me/${row.phone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${row.name}`}
                          title="Quick WhatsApp"
                          className="inline-flex size-11 items-center justify-center rounded-full border border-stone bg-white text-success transition-colors hover:bg-success/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                          <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
                        </a>
                        {row.selected ? (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={`request-row-${row.id}`}
                            onClick={() => setExpandedId(expanded ? null : row.id)}
                            className="inline-flex h-11 items-center gap-1 rounded-sm bg-ink px-3 font-body text-caption text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                          >
                            Inspect
                            <Eye aria-hidden="true" className="size-4" strokeWidth={1.5} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={`request-row-${row.id}`}
                            aria-label={`Show request details for ${row.name}`}
                            onClick={() => setExpandedId(expanded ? null : row.id)}
                            className={cn(
                              "inline-flex size-11 items-center justify-center rounded-full border border-stone bg-white text-slate transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                              expanded && "border-ink text-ink",
                            )}
                          >
                            {dimmed ? (
                              <Eye aria-hidden="true" className="size-5" strokeWidth={1.5} />
                            ) : (
                              <MoreHorizontal aria-hidden="true" className="size-5" strokeWidth={1.5} />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  <tr hidden={!expanded} className="bg-ivory">
                    <td colSpan={7} id={`request-row-${row.id}`} className="px-4 py-4">
                      <p className="max-w-2xl font-body text-small text-slate">{row.note}</p>
                      <dl className="mt-3 grid grid-cols-1 gap-2 font-body text-caption sm:grid-cols-3">
                        <div>
                          <dt className="text-mist">Funding</dt>
                          <dd className="font-medium text-ink">{row.funding}</dd>
                        </div>
                        <div>
                          <dt className="text-mist">Timeline note</dt>
                          <dd className="font-medium text-ink">{row.statusNote}</dd>
                        </div>
                        <div>
                          <dt className="text-mist">Contact</dt>
                          <dd className="font-medium text-ink">{row.phone}</dd>
                        </div>
                      </dl>
                    </td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone bg-ivory p-4 font-body text-caption text-slate">
        <p className="flex flex-wrap items-center gap-2">
          <span>{vehicleRequestTableFooter.left}</span>
          <span aria-hidden="true" className="text-stone">
            |
          </span>
          <span className="text-mist">{vehicleRequestTableFooter.note}</span>
        </p>
        {/* TODO(KHANS TRADING Ltd / backend): pagination wired with the requests query contract. */}
        <nav aria-label="Vehicle request pages" className="flex items-center gap-1">
          <button
            type="button"
            disabled
            aria-label="Previous page"
            className="inline-flex size-11 items-center justify-center rounded-sm border border-stone bg-white text-slate disabled:opacity-40"
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </button>
          {[1, 2, 3].map((page) => (
            <button
              key={page}
              type="button"
              aria-current={page === 1 ? "page" : undefined}
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-sm font-body text-small transition-colors",
                page === 1
                  ? "bg-ink font-medium text-white"
                  : "border border-stone bg-white text-slate hover:text-ink",
              )}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next page"
            className="inline-flex size-11 items-center justify-center rounded-sm border border-stone bg-white text-slate transition-colors hover:text-ink"
          >
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </button>
        </nav>
      </div>
    </div>
  );
}
