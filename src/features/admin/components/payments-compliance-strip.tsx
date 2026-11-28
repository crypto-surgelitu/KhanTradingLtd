import { ShieldCheck } from "lucide-react";

// DESIGN.md Section 8, Admin Screen K compliance strip (docs/design/
// admin-payments.json): reconciliation status and the two active banking /
// mobile-money feed integrations.

const integrations = ["Stanbic Direct API: Active", "Safaricom Daraja: Active"] as const;

export function PaymentsComplianceStrip() {
  return (
    <section
      aria-label="Reconciliation and integrations"
      className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-stone bg-white p-4 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ivory text-slate"
        >
          <ShieldCheck className="size-4" strokeWidth={1.5} />
        </span>
        <div>
          <p className="font-body text-small font-medium text-ink">
            Automated KRA eTIMS &amp; Banking Reconciliation
          </p>
          <p className="font-body text-caption text-slate">
            Receipt records are cryptographically timestamped and mirrored to KHANS TRADING
            secondary ledger.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {integrations.map((integration) => (
          <span
            key={integration}
            className="inline-flex items-center gap-1.5 rounded-sm bg-success/10 px-2.5 py-1 font-body text-caption font-medium text-success"
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {integration}
          </span>
        ))}
      </div>
    </section>
  );
}
