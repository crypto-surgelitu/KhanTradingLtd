import { ArrowUp, BadgeCheck, Clock, Landmark, Wallet } from "lucide-react";

// DESIGN.md Section 8, Admin Screen K summary cards (docs/design/
// admin-payments.json): Total Received, Pending Verification, Finance
// Disbursements and Direct Settlements. Values are the design's SAMPLE figures
// (payments-mocks.ts holds the transaction rows).

type PaymentStat = {
  label: string;
  value: string;
  icon: typeof Wallet;
  iconTone: string;
  trend: { label: string; tone: "success" | "warning" | "info"; up?: boolean };
  note: string;
};

const stats: PaymentStat[] = [
  {
    label: "Total Received (Month)",
    value: "KSh 42,650,000",
    icon: Wallet,
    iconTone: "bg-champagne-tint text-champagne-dark",
    trend: { label: "+14.2%", tone: "success", up: true },
    note: "vs last month • 28 verified transactions",
  },
  {
    label: "Pending Verification",
    value: "KSh 3,800,000",
    icon: Clock,
    iconTone: "bg-warning/10 text-warning",
    trend: { label: "4 awaiting match", tone: "warning" },
    note: "• Bank wires & M-Pesa",
  },
  {
    label: "Finance Disbursements",
    value: "KSh 24,500,000",
    icon: Landmark,
    iconTone: "bg-info/10 text-info",
    trend: { label: "3 Banking Partners", tone: "info" },
    note: "• Stanbic, NCBA, I&M",
  },
  {
    label: "Direct Settlements",
    value: "KSh 14,350,000",
    icon: BadgeCheck,
    iconTone: "bg-success/10 text-success",
    trend: { label: "Reconciled & Banked", tone: "success" },
    note: "• Custody cleared",
  },
];

const trendToneClasses: Record<PaymentStat["trend"]["tone"], string> = {
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
};

export function PaymentsStats() {
  return (
    <section
      aria-label="Payments summary"
      className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map((stat) => (
        <article
          key={stat.label}
          className="flex flex-col justify-between rounded-md border border-stone bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-body text-eyebrow uppercase text-slate">{stat.label}</p>
              <p className="mt-1 font-heading text-price tabular-nums text-ink">{stat.value}</p>
            </div>
            <span
              aria-hidden="true"
              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${stat.iconTone}`}
            >
              <stat.icon className="size-5" strokeWidth={1.5} />
            </span>
          </div>
          <div className="-mx-6 -mb-6 mt-4 flex flex-wrap items-center gap-2 bg-ivory/60 px-6 py-2">
            <span
              className={`inline-flex items-center gap-1 font-body text-caption font-semibold ${trendToneClasses[stat.trend.tone]}`}
            >
              {stat.trend.up ? (
                <ArrowUp aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
              ) : null}
              {stat.trend.label}
            </span>
            <span className="font-body text-caption text-slate">{stat.note}</span>
          </div>
        </article>
      ))}
    </section>
  );
}
