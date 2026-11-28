import { cn } from "@/lib/utils";
import type { EnquiriesTone } from "@/features/admin/components/enquiries-mocks";

// Status pill drawn in the vehicle-requests table of the approved export
// (docs/design/admin-enquiries.json): tinted pill, tone border and a dot.
// Text always accompanies colour (DESIGN.md Section 11).

const toneStyles: Record<EnquiriesTone, string> = {
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/20 bg-warning/10 text-warning",
  info: "border-info/20 bg-info/10 text-info",
  ink: "border-ink bg-ink text-white",
  muted: "border-stone bg-stone text-slate",
  champagne: "border-champagne/40 bg-champagne-tint text-champagne-dark",
};

const dotStyles: Record<EnquiriesTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  ink: "bg-white",
  muted: "bg-slate",
  champagne: "bg-champagne",
};

type EnquiriesRequestStatusPillProps = {
  label: string;
  tone: EnquiriesTone;
  pulse?: boolean;
};

export function EnquiriesRequestStatusPill({
  label,
  tone,
  pulse,
}: EnquiriesRequestStatusPillProps) {
  return (
    <span
      aria-label={`Status: ${label}`}
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 font-body text-caption font-medium",
        toneStyles[tone],
      )}
    >
      {tone === "muted" ? null : (
        <span
          aria-hidden="true"
          className={cn("mr-1.5 size-1.5 rounded-full", dotStyles[tone], pulse && "motion-safe:animate-pulse")}
        />
      )}
      {label}
    </span>
  );
}
