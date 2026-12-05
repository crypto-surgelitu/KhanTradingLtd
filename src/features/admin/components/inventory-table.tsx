import Image from "next/image";
import Link from "next/link";
import { CarFront, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { InventoryRow } from "@/features/admin/mocks";

// DESIGN.md Screen C inventory table: checkbox, thumbnail, vehicle
// specification, price & duty, status, featured toggle, date added and the
// actions menu trigger. The table scrolls horizontally on small screens.
// Rows are real inventory from getAdminInventory (shapes: InventoryRow).

export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  return (
    <form className="overflow-x-auto rounded-md border border-stone bg-white">
      {/* TODO(KHANS TRADING Ltd / backend): bulk actions (Mark as sold,
          Feature, Delete) submit here once the inventory actions land —
          see docs/TASKS.md. Selection state is uncontrolled until then. */}
      <table aria-label="Vehicle inventory" className="w-full min-w-4xl text-left">
        <thead>
          <tr className="border-b border-stone">
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Preview
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Vehicle Specification
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Price &amp; Duty
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Featured
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Date Added
            </th>
            <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center font-body text-small text-slate">
                No vehicles found in inventory.
              </td>
            </tr>
          ) : rows.map((row) => (
            <tr
              key={row.id}
              className={cn(
                "border-b border-stone last:border-0",
                row.selected ? "bg-champagne-tint/40" : undefined,
              )}
            >
              <td className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="selected"
                    value={row.id}
                    defaultChecked={row.selected}
                    aria-label={`Select ${row.title}`}
                    className="size-4 rounded border-stone accent-ink"
                  />
                  <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-ivory">
                    {row.image ? (
                      <Image
                        src={row.image}
                        alt={row.imageAlt}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <CarFront aria-hidden="true" className="size-8 text-mist" strokeWidth={1.5} />
                    )}
                  </div>
                  {row.selected ? (
                    <span className="font-body text-caption text-champagne-dark">
                      Selected
                    </span>
                  ) : null}
                </div>
              </td>
              <th scope="row" className="px-4 py-4 text-left font-normal">
                <p className="font-body text-small font-medium text-ink">{row.title}</p>
                <p className="font-body text-caption text-slate">
                  {row.specs} <span aria-hidden="true">•</span> {row.reg}
                </p>
              </th>
              <td className="px-4 py-4">
                <p className="font-heading text-price tabular-nums text-ink">{row.price}</p>
                <p className="font-body text-caption text-mist">{row.dutyNote}</p>
              </td>
              <td className="px-4 py-4">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-4 py-4">
                <input
                  type="checkbox"
                  role="switch"
                  name="featured"
                  value={row.id}
                  defaultChecked={row.featured}
                  aria-label={`Feature ${row.title}`}
                  className="size-5 rounded-full border-stone accent-ink"
                />
              </td>
              <td className="px-4 py-4">
                <p className="font-body text-small text-ink">{row.dateAdded}</p>
                <p className="font-body text-caption text-mist">{row.addedAgo}</p>
              </td>
              <td className="px-4 py-4">
                <details className="relative">
                  <summary
                    aria-label={`Actions for ${row.title}`}
                    className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-slate transition-colors hover:bg-champagne-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <MoreVertical aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  </summary>
                  <div className="absolute right-0 top-full z-20 mt-1 flex min-w-40 flex-col rounded-md border border-stone bg-white p-1 shadow-md">
                    <Link
                      href={`/staff/vehicles/${row.id}/edit`}
                      className="rounded-sm px-3 py-2 font-body text-small text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
                    >
                      Edit
                    </Link>
                    <span title="Coming soon">
                      <button
                        type="button"
                        disabled
                        aria-label="Mark as sold (Coming soon)"
                        className="w-full cursor-not-allowed rounded-sm px-3 py-2 text-left font-body text-small text-mist"
                      >
                        Mark as sold
                      </button>
                    </span>
                    <span title="Coming soon">
                      <button
                        type="button"
                        disabled
                        aria-label="Delete (Coming soon)"
                        className="w-full cursor-not-allowed rounded-sm px-3 py-2 text-left font-body text-small text-mist"
                      >
                        Delete
                      </button>
                    </span>
                  </div>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </form>
  );
}
