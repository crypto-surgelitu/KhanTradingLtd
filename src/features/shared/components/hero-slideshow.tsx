"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  src: string;
  alt: string;
};

type HeroSlideshowProps = {
  slides: readonly HeroSlide[];
  label: string;
  intervalMs?: number;
  overlayClassName?: string;
  controlsClassName?: string;
};

// Reusable accessible background slideshow for Home, About, and Contact heroes.
// Auto-advances every ~5s, pauses on hover or keyboard focus, and respects
// prefers-reduced-motion. Controls meet 44x44px minimum touch targets.
export function HeroSlideshow({
  slides,
  label,
  intervalMs = 5000,
  overlayClassName = "bg-ink/50",
  controlsClassName,
}: HeroSlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const count = slides.length;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const goToNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goToPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(goToNext, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs, isPaused, prefersReducedMotion, goToNext]);

  if (count === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="absolute inset-0 overflow-hidden"
    >
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {`Slide ${activeIndex + 1} of ${count}: ${slides[activeIndex]?.alt ?? ""}`}
      </div>

      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={slide.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${index + 1} of ${count}`}
            aria-hidden={!isActive}
            className={cn(
              "absolute inset-0 motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-design",
              isActive
                ? "opacity-100 motion-safe:scale-100"
                : "pointer-events-none opacity-0 motion-safe:scale-103",
            )}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0",
          overlayClassName,
        )}
      />

      {count > 1 && (
        <div
          className={cn(
            "pointer-events-auto absolute right-4 bottom-4 z-20 flex items-center gap-3 sm:right-6 lg:right-8",
            controlsClassName,
          )}
        >
          <button
            type="button"
            onClick={goToPrev}
            aria-label="Previous slide"
            className="inline-flex size-11 items-center justify-center rounded-full border border-white/25 bg-ink/70 text-white backdrop-blur-md transition-colors duration-200 ease-design hover:border-champagne hover:bg-ink hover:text-champagne focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
          >
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>

          <div
            role="group"
            aria-label="Choose slide"
            className="flex items-center gap-1 rounded-full border border-white/20 bg-ink/70 px-2 py-1 backdrop-blur-md"
          >
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.src}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  className="inline-flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block h-2 rounded-full transition-all duration-300 ease-design",
                      isActive ? "w-6 bg-champagne" : "w-2 bg-white/50 hover:bg-white/80",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next slide"
            className="inline-flex size-11 items-center justify-center rounded-full border border-white/25 bg-ink/70 text-white backdrop-blur-md transition-colors duration-200 ease-design hover:border-champagne hover:bg-ink hover:text-champagne focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:active:scale-98"
          >
            <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}
