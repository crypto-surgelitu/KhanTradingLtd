import { cn } from "@/lib/utils";

// DESIGN.md Section 3.1 status badges. Text labels always accompany colour
// (Section 11: status is never conveyed by colour alone). Solid/opaque backing
// guarantees contrast and legibility when overlaid on vehicle photography.
const statusStyles: Record<VehicleStatus, string> = {
  in_stock: "border border-success bg-white text-success",
  new_arrival: "border border-champagne bg-ink text-white",
  reserved: "border border-warning bg-champagne-tint text-warning",
  sold: "border border-stone bg-stone text-slate",
  incoming: "border border-info bg-white text-info",
};

const statusDots: Record<VehicleStatus, string> = {
  in_stock: "bg-success",
  new_arrival: "bg-champagne",
  reserved: "bg-warning",
  sold: "bg-slate",
  incoming: "bg-info",
};

const statusLabels: Record<VehicleStatus, string> = {
  in_stock: "In Stock",
  new_arrival: "New Arrival",
  reserved: "Reserved",
  sold: "Sold",
  incoming: "Incoming",
};

export type VehicleStatus =
  | "in_stock"
  | "new_arrival"
  | "reserved"
  | "sold"
  | "incoming";

type StatusBadgeProps = {
  status: VehicleStatus;
  className?: string;
};

// Capsule badge: 26px tall via caption line + 4px padding, 10px sides (Section 4).
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-body text-caption font-semibold shadow-sm",
        statusStyles[status],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", statusDots[status])}
      />
      {statusLabels[status]}
    </span>
  );
}
