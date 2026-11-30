import { cn } from "@/lib/utils";
import type { StatusTone } from "@/features/admin/mocks";

// Tone pill for admin workflow states (enquiries, viewings, shipments).
// Text always accompanies colour (DESIGN.md Section 11).

const toneStyles: Record<StatusTone, string> = {
  success: "border border-success bg-white text-success",
  warning: "border border-warning bg-champagne-tint text-warning",
  info: "border border-info bg-white text-info",
  ink: "border border-champagne bg-ink text-white",
  muted: "border border-stone bg-stone text-slate",
};

type AdminStatusPillProps = {
  label: string;
  tone: StatusTone;
  /** Optional leading icon (for example a check or clock), 14px Lucide. */
  icon?: React.ReactNode;
  className?: string;
};

export function AdminStatusPill({ label, tone, icon, className }: AdminStatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-caption font-semibold",
        toneStyles[tone],
        className,
      )}
    >
      {icon}
      {label}
    </span>
  );
}
