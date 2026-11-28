import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Landmark,
  MoreVertical,
  Smartphone,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminStatusPill } from "@/features/admin/components/admin-status-pill";
import { paymentRows, type PaymentMethodIcon } from "@/features/admin/components/payments-mocks";

// DESIGN.md Section 8, Admin Screen K transactions table (docs/design/
// admin-payments.json): a semantic table on tablet and up, and stacked cards
// below so the mobile layout needs no horizontal scrolling. Rows are the
// labelled SAMPLE data in payments-mocks.ts.

const methodIcons: Record<PaymentMethodIcon, typeof Landmark> = {
  landmark: Landmark,
  smartphone: Smartphone,
  wallet: Wallet,
};

const actionButtons = [
  { label: "View official receipt", icon: Eye },
  { label: "Download receipt", icon: Download },
  { label: "More actions", icon: MoreVertical },
] as const;

// Unmatched rows only expose the match action and the overflow menu
// (docs/design/admin-payments.json): there is no verified receipt yet.
function visibleActions(hasPendingAction: boolean) {
  return hasPendingAction
    ? actionButtons.filter((button) => button.label === "More actions")
    : actionButtons;
}

const tagStyles = "rounded bg-champagne-tint px-1.5 py-0.5 font-body text-caption uppercase text-champagne-dark";

function MethodCell({ row }: { row: (typeof paymentRows)[number] }) {
  const Icon = methodIcons[row.method.icon];
  return (
    <>
      <div className="flex items-center gap-1.5 font-body text-small font-medium text-ink">
        <Icon
          aria-hidden="true"
          className={cn("size-4", row.status.tone === "warning" ? "text-warning" : "text-slate")}
          strokeWidth={1.5}
        />
        {row.method.label}
      </div>
      <p className="mt-0.5 font-body text-caption text-slate">{row.method.reference}</p>
    </>
  );
}

function AmountCell({ row }: { row: (typeof paymentRows)[number] }) {
  return (
    <div className="text-right">
      <p className="font-heading text-price tabular-nums text-ink">{row.amount}</p>
      <p
        className={cn(
          "font-body text-caption",
          row.amountNoteTone === "warning" ? "text-warning" : "text-slate",
        )}
      >
        {row.amountNote}
      </p>
    </div>
  );
}

function StatusCell({ row }: { row: (typeof paymentRows)[number] }) {
  return (
    <AdminStatusPill
      label={row.status.label}
      tone={row.status.tone}
      icon={
        row.status.tone === "success" ? (
          <CheckCircle2 aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
        ) : (
          <Clock aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
        )
      }
    />
  );
}

export function PaymentsTable() {
  return (
    <div className="rounded-md border border-stone bg-white shadow-sm">
      {/* Desktop and tablet: semantic transactions table. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-ivory font-body text-eyebrow uppercase text-slate">
              <th scope="col" className="px-6 py-3.5">Receipt &amp; Date</th>
              <th scope="col" className="px-4 py-3.5">Customer Dossier</th>
              <th scope="col" className="px-4 py-3.5">Vehicle &amp; Contract Ref</th>
              <th scope="col" className="px-4 py-3.5">Method &amp; Channel</th>
              <th scope="col" className="px-4 py-3.5 text-right">Settlement Amount</th>
              <th scope="col" className="px-4 py-3.5 text-center">Status</th>
              <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone font-body text-small">
            {paymentRows.map((row) => (
              <tr key={row.receipt} className="transition-colors hover:bg-ivory">
                <td className="px-6 py-4">
                  <p className="font-heading text-small font-semibold tracking-tight text-ink">
                    {row.receipt}
                  </p>
                  <p className="mt-0.5 font-body text-caption text-slate">{row.dateTime}</p>
                </td>
                <td className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{row.customer.name}</span>
                    {row.customer.tag ? (
                      <span className={tagStyles}>{row.customer.tag}</span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 font-body text-caption text-mist">{row.customer.contact}</p>
                </td>
                <td className="px-4 py-4">
                  <p className="max-w-xs truncate font-medium text-ink">{row.vehicle}</p>
                  <Link
                    href={`/admin/deals/${row.dealId}`}
                    className="mt-0.5 inline-flex items-center gap-1 font-body text-caption text-champagne-dark transition-colors hover:text-ink"
                  >
                    {row.dealRef}
                    <ExternalLink aria-hidden="true" className="size-3" strokeWidth={1.5} />
                  </Link>
                </td>
                <td className="px-4 py-4">
                  <MethodCell row={row} />
                </td>
                <td className="px-4 py-4">
                  <AmountCell row={row} />
                </td>
                <td className="px-4 py-4 text-center">
                  <StatusCell row={row} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-1">
                    {row.pendingAction ? (
                      <button
                        type="button"
                        className="inline-flex h-11 items-center rounded-sm bg-ink px-4 font-body text-caption font-semibold text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        {row.pendingAction}
                      </button>
                    ) : null}
                    {visibleActions(Boolean(row.pendingAction)).map((button) => (
                        <button
                          key={button.label}
                          type="button"
                          aria-label={button.label}
                          title={button.label}
                          className="flex size-11 items-center justify-center rounded-sm text-slate transition-colors hover:bg-ivory hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:size-10"
                        >
                          <button.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked payment cards. */}
      <ul className="flex flex-col divide-y divide-stone md:hidden">
        {paymentRows.map((row) => (
          <li key={row.receipt} className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-heading text-small font-semibold text-ink">{row.receipt}</p>
                <p className="font-body text-caption text-slate">{row.dateTime}</p>
              </div>
              <StatusCell row={row} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-small font-medium text-ink">{row.customer.name}</span>
                {row.customer.tag ? <span className={tagStyles}>{row.customer.tag}</span> : null}
              </div>
              <p className="font-body text-caption text-mist">{row.customer.contact}</p>
            </div>
            <div>
              <p className="font-body text-small text-ink">{row.vehicle}</p>
              <Link
                href={`/admin/deals/${row.dealId}`}
                className="inline-flex items-center gap-1 font-body text-caption text-champagne-dark"
              >
                {row.dealRef}
                <ExternalLink aria-hidden="true" className="size-3" strokeWidth={1.5} />
              </Link>
            </div>
            <MethodCell row={row} />
            <AmountCell row={row} />
            <div className="flex items-center gap-2">
              {row.pendingAction ? (
                <button
                  type="button"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-sm bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {row.pendingAction}
                </button>
              ) : null}
              {visibleActions(Boolean(row.pendingAction)).map((button) => (
                <button
                  key={button.label}
                  type="button"
                  aria-label={button.label}
                  title={button.label}
                  className="flex size-11 items-center justify-center rounded-sm border border-stone text-slate transition-colors hover:bg-ivory hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <button.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
