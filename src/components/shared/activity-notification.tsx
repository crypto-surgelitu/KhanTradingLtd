"use client";

import { useEffect, useState, type FocusEvent } from "react";
import { Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ActivityItem = {
  heading: string;
  body: string;
  timeAgo: string;
};

// Capped at 6 mock showroom activity messages so the feed never feels spammy.
const ACTIVITY_ITEMS: readonly ActivityItem[] = [
  {
    heading: "Vehicle Reserved",
    body: "A customer in Nairobi just reserved a Land Cruiser.",
    timeAgo: "Just now",
  },
  {
    heading: "Active Showroom Interest",
    body: "3 people are viewing this Range Rover right now.",
    timeAgo: "2 minutes ago",
  },
  {
    heading: "Private Viewing Booked",
    body: "A buyer in Karen scheduled a showroom viewing for a Defender 110.",
    timeAgo: "4 minutes ago",
  },
  {
    heading: "Inspection Completed",
    body: "A Mercedes-Benz GLE 450 just passed its 150-point showroom check.",
    timeAgo: "7 minutes ago",
  },
  {
    heading: "Trade-In Valuation Requested",
    body: "A client in Westlands submitted a Prado TX-L for trade-in appraisal.",
    timeAgo: "11 minutes ago",
  },
  {
    heading: "New Sourcing Request",
    body: "A customer in Mombasa requested a custom Porsche Cayenne import.",
    timeAgo: "15 minutes ago",
  },
];

const INITIAL_DELAY_MS = 12000;
const CYCLE_INTERVAL_MS = 15000;
const REDUCED_MOTION_INTERVAL_MS = 28000;
const VISIBLE_DURATION_MS = 6000;

export function ActivityNotification() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDismissedSession, setIsDismissedSession] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [shownCount, setShownCount] = useState(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Schedule the next notification slide-in every ~15s (or 28s under reduced
  // motion), capped at the 6 rotating messages per page session.
  useEffect(() => {
    if (
      isDismissedSession ||
      isVisible ||
      isPaused ||
      shownCount >= ACTIVITY_ITEMS.length
    ) {
      return;
    }

    const delay =
      shownCount === 0
        ? INITIAL_DELAY_MS
        : prefersReducedMotion
          ? REDUCED_MOTION_INTERVAL_MS
          : CYCLE_INTERVAL_MS;

    const showTimer = window.setTimeout(() => {
      setCurrentIndex(shownCount % ACTIVITY_ITEMS.length);
      setIsVisible(true);
      setShownCount((count) => count + 1);
    }, delay);

    return () => window.clearTimeout(showTimer);
  }, [
    isDismissedSession,
    isVisible,
    isPaused,
    shownCount,
    prefersReducedMotion,
  ]);

  // Auto-dismiss ~6s after appearing; pauses while hovered or focused.
  useEffect(() => {
    if (!isVisible || isPaused) return;

    const hideTimer = window.setTimeout(() => {
      setIsVisible(false);
    }, VISIBLE_DURATION_MS);

    return () => window.clearTimeout(hideTimer);
  }, [isVisible, isPaused]);

  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      setIsPaused(false);
    }
  };

  if (isDismissedSession) return null;

  const item = ACTIVITY_ITEMS[currentIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={handleBlurCapture}
      className={cn(
        "fixed bottom-4 left-4 z-30 max-w-xs rounded-lg border border-stone/10 bg-white p-4 shadow-lg transition-all duration-300 ease-design sm:bottom-6 sm:left-6",
        isVisible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0 motion-reduce:translate-y-0",
      )}
    >
      <span className="sr-only">Recent showroom activity: </span>
      {item && isVisible && (
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-champagne-tint text-champagne-dark"
          >
            <Sparkles className="size-4" strokeWidth={1.5} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2 shrink-0 rounded-full bg-champagne"
              />
              <p className="truncate font-heading text-small font-medium text-ink">
                {item.heading}
              </p>
            </div>
            <p className="mt-1 font-body text-small text-sm text-slate">
              {item.body}
            </p>
            <p className="mt-1 font-body text-caption text-mist">
              {item.timeAgo}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsVisible(false);
              setIsDismissedSession(true);
            }}
            aria-label="Dismiss activity notifications"
            className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:bg-ivory hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}
