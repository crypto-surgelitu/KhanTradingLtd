import Image from "next/image";
import { cn } from "@/lib/utils";
import { AdminStatusPill } from "@/features/admin/components/admin-status-pill";
import type { CostingRow } from "@/features/admin/mocks";

const marginChipTones: Record<CostingRow["marginTone"], string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
};

const marginValueTones: Record<CostingRow["marginTone"], string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

export function CostingTable({ rows }: { rows: CostingRow[] }) {
  return (
    <section
      aria-label="Vehicle costing ledger"
      className="overflow-hidden rounded-md border border-stone bg-white shadow-sm"
    >
      <div className="overflow-x-auto">
        <table aria-label="Vehicle costing ledger" className="w-full text-left">
          <caption className="sr-only">
            Vehicle costing ledger with landed cost, asking price and margin per stock unit
          </caption>
          <thead>
            <tr className="border-b border-stone">
              <th scope="col" className="px-4 py-3 font-body text-small font-semibold text-slate">
                Vehicle &amp; Stock ID
              </th>
              <th scope="col" className="px-3 py-3 text-center font-body text-small font-semibold text-slate">
                Days
              </th>
              <th scope="col" className="px-3 py-3 text-right font-body text-small font-semibold text-slate">
                Landed Cost
              </th>
              <th scope="col" className="px-3 py-3 text-right font-body text-small font-semibold text-slate">
                Asking Price
              </th>
              <th scope="col" className="px-3 py-3 text-right font-body text-small font-semibold text-slate">
                Margin / Yield
              </th>
              <th scope="col" className="px-3 py-3 text-center font-body text-small font-semibold text-slate">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center font-body text-small text-slate">
                  No costing records found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.stockRef} className="transition-colors hover:bg-stone/20">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <Image
                        src={row.image}
                        alt={row.imageAlt}
                        width={512}
                        height={279}
                        sizes="48px"
                        className="h-9 w-12 shrink-0 rounded-sm border border-stone object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-heading text-small font-medium text-ink">
                          {row.title}
                        </p>
                        <p className="flex items-center gap-2 font-body text-caption text-slate">
                          <span className="font-semibold text-champagne-dark">{row.stockRef}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{row.origin}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <span className="inline-block rounded-sm bg-stone/60 px-2 py-0.5 font-body text-caption font-medium text-slate">
                      {row.days}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-heading text-small tabular-nums text-ink">
                    {row.landed}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-heading text-small font-medium tabular-nums text-ink">
                    {row.asking}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right">
                    <div
                      className={cn(
                        "font-heading text-small font-medium tabular-nums",
                        marginValueTones[row.marginTone],
                      )}
                    >
                      {row.profit}
                    </div>
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-sm px-1.5 py-0.5 font-body text-caption font-semibold",
                        marginChipTones[row.marginTone],
                      )}
                    >
                      {row.margin}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <AdminStatusPill label={row.status} tone={row.statusTone} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
