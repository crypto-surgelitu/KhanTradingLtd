"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const CARD_SELECTOR = "main article, main details, main [data-reveal]";
const PENDING_CLASSES = ["opacity-0", "translate-y-2"];
const TRANSITION_CLASSES = [
  "motion-safe:transition-all",
  "motion-safe:duration-300",
  "motion-safe:ease-design",
];
const STAGGER_DELAY_CLASSES = ["", "delay-75", "delay-100", "delay-150"];

// Lightweight IntersectionObserver leaf that adds staggered entrance animations
// to public-site cards using Tailwind design-token classes only (no <style> or
// inline styles). Scoped to the public <main> landmark and respects
// prefers-reduced-motion.
export function ScrollRevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(CARD_SELECTOR),
    );

    if (targets.length === 0) return;

    const parentCounts = new Map<Element, number>();
    for (const el of targets) {
      const parent = el.parentElement;
      const index = parent ? (parentCounts.get(parent) ?? 0) : 0;
      if (parent) parentCounts.set(parent, index + 1);

      el.classList.add(...TRANSITION_CLASSES);
      const delayClass = STAGGER_DELAY_CLASSES[index % 4];

      const rect = el.getBoundingClientRect();
      if (rect.top >= window.innerHeight * 0.92 || rect.bottom <= 0) {
        el.classList.add(...PENDING_CLASSES);
        if (delayClass) el.classList.add(delayClass);
        el.dataset.revealPending = "true";
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.classList.remove(...PENDING_CLASSES);
            delete target.dataset.revealPending;
            observer.unobserve(target);
          }
        }
      },
      { rootMargin: "0px 0px -48px 0px", threshold: 0.08 },
    );

    for (const el of targets) {
      if (el.dataset.revealPending === "true") {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
      for (const el of targets) {
        el.classList.remove(...PENDING_CLASSES);
        delete el.dataset.revealPending;
      }
    };
  }, [pathname]);

  return null;
}
