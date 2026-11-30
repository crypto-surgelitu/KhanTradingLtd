"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

// DESIGN.md Section 5.3 floating elements: a quiet ink circle with the
// champagne accent, revealed once the visitor is deep enough in the page to
// want it. It sits at bottom-20, directly above the WhatsApp float at
// bottom-4, so the two never overlap, and the scroll is instant when the
// visitor prefers reduced motion (Section 3.4).

const SCROLL_THRESHOLD = 400;

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Never leave keyboard focus on a control that has just been hidden from
  // assistive technology (an aria-hidden ancestor must not hold focus).
  useEffect(() => {
    const button = buttonRef.current;
    if (!visible && button && button === document.activeElement) {
      button.blur();
    }
  }, [visible]);

  const handleClick = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleClick}
      aria-label="Back to top"
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
      className={cn(
        "fixed right-4 bottom-20 z-40 flex size-12 items-center justify-center rounded-full bg-ink text-champagne shadow-lg transition duration-300 ease-design hover:bg-graphite motion-reduce:transition-none",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-2 opacity-0 motion-reduce:translate-y-0",
      )}
    >
      <ArrowUp aria-hidden="true" className="size-5" strokeWidth={1.5} />
    </button>
  );
}
