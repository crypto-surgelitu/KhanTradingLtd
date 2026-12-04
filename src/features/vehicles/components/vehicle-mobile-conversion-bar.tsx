"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookmarkPlus, CalendarDays } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

// DESIGN.md Screen 3 mobile sticky bottom conversion bar: appears on mobile
// screens once the visitor scrolls past the hero gallery and price block.
// Displays the vehicle price on the left and prominent "Book Viewing" /
// "Reserve" conversion actions on the right. Respects prefers-reduced-motion.

type VehicleMobileConversionBarProps = {
  vehicleId: string;
  price: number;
  priceNote: string;
};

export function VehicleMobileConversionBar({
  vehicleId,
  price,
  priceNote,
}: VehicleMobileConversionBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      // Reveal once the user scrolls past the main hero image and price header (~420px).
      setVisible(window.scrollY > 420);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  return (
    <div
      role="region"
      aria-label="Quick conversion actions"
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 border-t border-stone bg-white px-4 py-3 shadow-lg motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-design motion-reduce:transition-none lg:hidden",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-caption text-slate">{priceNote}</p>
          <p className="truncate font-heading text-price font-semibold tabular-nums text-ink">
            {formatCurrency(price)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/book-viewing?vehicleId=${encodeURIComponent(vehicleId)}`}
            tabIndex={visible ? 0 : -1}
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "h-11 gap-2 px-3 text-small",
            )}
          >
            <CalendarDays aria-hidden="true" className="size-5" strokeWidth={1.5} />
            <span>Book Viewing</span>
          </Link>
          <Link
            href={`/vehicles/${vehicleId}/reserve`}
            tabIndex={visible ? 0 : -1}
            className={cn(
              buttonVariants({ variant: "primary" }),
              "h-11 gap-2 px-4 text-small",
            )}
          >
            <BookmarkPlus
              aria-hidden="true"
              className="size-5 text-champagne"
              strokeWidth={1.5}
            />
            <span>Reserve</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
