import { Lock, Mail, Search, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { enquiriesStats, type EnquiriesTone } from "@/features/admin/components/enquiries-mocks";

// DESIGN.md Section 8 Admin Screen E — KPI summary strip from the approved
// export (docs/design/admin-enquiries.json). Presentational; values come from
// the labelled SAMPLE mock and swap for the enquiries query contract later.

const statIcons: Record<string, React.ElementType> = {
  search: Search,
  mail: Mail,
  lock: Lock,
  trend: TrendingUp,
};

const footTones: Record<EnquiriesTone, string> = {
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  ink: "font-medium text-ink",
  muted: "text-mist",
  champagne: "text-champagne-dark",
};

const chipTones: Record<string, string> = {
  search: "bg-champagne-tint text-champagne-dark",
  mail: "bg-stone text-ink",
  lock: "bg-warning/10 text-warning",
  trend: "bg-success/10 text-success",
};

export function EnquiriesKpiStrip() {
  return (
    <section aria-label="Enquiry and request summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {enquiriesStats.map((stat) => {
        const Icon = statIcons[stat.icon] ?? Search;
        return (
          <article
            key={stat.label}
            className="flex flex-col gap-2 rounded-md border border-stone bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="font-body text-eyebrow uppercase text-slate">{stat.label}</p>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 items-center justify-center rounded-full",
                  chipTones[stat.icon],
                )}
              >
                <Icon className="size-5" strokeWidth={1.5} />
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-price tabular-nums text-ink">{stat.value}</span>
              {stat.trend ? (
                <span className="flex items-center gap-1 font-body text-caption text-success">
                  <TrendingUp aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  {stat.trend}
                </span>
              ) : null}
              <span className="font-body text-caption uppercase text-mist">{stat.unit}</span>
            </div>
            <div
              className={cn(
                "flex items-center gap-2 border-t border-stone/50 pt-2 font-body text-caption text-slate",
                stat.footAlign === "split" && "justify-between",
              )}
            >
              {stat.foot.flatMap((item, index) => {
                const nodes: React.ReactNode[] = [];
                if (index > 0 && stat.footAlign === "inline") {
                  nodes.push(
                    <span key={`sep-${index}`} aria-hidden="true" className="text-stone">
                      ·
                    </span>,
                  );
                }
                nodes.push(
                  <span key={item.text} className={cn(footTones[item.tone])}>
                    {item.text}
                  </span>,
                );
                return nodes;
              })}
            </div>
          </article>
        );
      })}
    </section>
  );
}
