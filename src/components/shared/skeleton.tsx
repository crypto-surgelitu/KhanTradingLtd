import { cn } from "@/lib/utils";

// Loading placeholders (DESIGN.md Section 6: loading states). Neutral slate at
// 10% on white cards keeps them quiet next to the real content; the pulse is
// disabled for visitors who prefer reduced motion (Section 3.4).
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-sm bg-slate/10 motion-reduce:animate-none",
        className,
      )}
    />
  );
}
