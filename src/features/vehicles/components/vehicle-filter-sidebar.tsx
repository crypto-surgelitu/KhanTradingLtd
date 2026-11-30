"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FilterCheckboxGroup } from "@/features/vehicles/components/filter-checkbox-group";
import {
  formatMillions,
  vehicleListBounds,
  vehicleListFilterOptions,
  type VehicleColourFamily,
  type VehicleListFilters,
} from "@/features/vehicles/mocks";

// DESIGN.md Screen 2 filter sidebar (280px sticky on desktop, full-height
// bottom-sheet drawer on mobile triggered by a "Filters" button). Collapsible
// filter sections, live custom-styled range sliders for Price and Year, and a
// prominent "Clear All Filters" button.

type VehicleFilterSidebarProps = {
  filters: VehicleListFilters;
  resultCount: number;
};

// Swatch paints are tokenised stand-ins for the design's paint chips; the
// Navy/Wine paints have no DESIGN.md token (see SUMMARY — token proposal open).
const colourSwatchStyles: Record<VehicleColourFamily, string> = {
  black: "bg-ink",
  white: "border border-stone bg-white",
  silver: "bg-stone",
  grey: "bg-slate",
  navy: "bg-info",
  red: "bg-danger",
  green: "bg-success",
};

const selectClasses =
  "h-12 w-full appearance-none rounded-sm border border-stone bg-white pl-4 pr-10 font-body text-body text-ink shadow-sm transition-colors hover:border-slate/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const sliderClasses =
  "h-11 w-full cursor-pointer accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

type FilterFormContentProps = {
  filters: VehicleListFilters;
  resultCount: number;
  idPrefix: string;
  onSubmitted?: () => void;
};

function FilterFormContent({
  filters,
  resultCount,
  idPrefix,
  onSubmitted,
}: FilterFormContentProps) {
  const { priceMin, priceMax, priceStep, yearMin, yearMax } = vehicleListBounds;
  const [priceFrom, setPriceFrom] = useState(filters.min_price ?? priceMin);
  const [priceTo, setPriceTo] = useState(filters.max_price ?? priceMax);
  const [yearFrom, setYearFrom] = useState(filters.year_from ?? yearMin);
  const [yearTo, setYearTo] = useState(filters.year_to ?? yearMax);

  useEffect(() => {
    setPriceFrom(filters.min_price ?? priceMin);
    setPriceTo(filters.max_price ?? priceMax);
    setYearFrom(filters.year_from ?? yearMin);
    setYearTo(filters.year_to ?? yearMax);
  }, [filters.min_price, filters.max_price, filters.year_from, filters.year_to, priceMin, priceMax, yearMin, yearMax]);

  return (
    <form
      method="get"
      action="/vehicles"
      onSubmit={onSubmitted}
      className="flex flex-col gap-6"
    >
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
      {filters.sort !== "newest" ? (
        <input type="hidden" name="sort" value={filters.sort} />
      ) : null}
      {filters.view !== "grid" ? (
        <input type="hidden" name="view" value={filters.view} />
      ) : null}

      <details open className="group border-b border-stone pb-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Make &amp; Model</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor={`${idPrefix}-filter-make`}
              className="font-body text-small font-medium text-ink"
            >
              Make
            </label>
            <div className="relative">
              <select
                id={`${idPrefix}-filter-make`}
                name="make"
                defaultValue={filters.make ?? ""}
                className={selectClasses}
              >
                <option value="">All Makes</option>
                {vehicleListFilterOptions.makes.map((make) => (
                  <option key={make} value={make}>
                    {make}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={`${idPrefix}-filter-model`}
              className="font-body text-small font-medium text-ink"
            >
              Model
            </label>
            <div className="relative">
              <select
                id={`${idPrefix}-filter-model`}
                name="model"
                defaultValue={filters.model ?? ""}
                className={selectClasses}
              >
                <option value="">All Models</option>
                {vehicleListFilterOptions.models.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
                strokeWidth={1.5}
              />
            </div>
          </div>
        </div>
      </details>

      <details open className="group border-b border-stone pb-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Body Type</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <fieldset className="mt-4">
          <legend className="sr-only">Body Type</legend>
          <div className="flex flex-wrap gap-2">
            {vehicleListFilterOptions.bodyTypes.map((body) => (
              <label
                key={body.value}
                className="inline-flex min-h-11 cursor-pointer items-center sm:min-h-fit"
              >
                <input
                  type="checkbox"
                  name="body_type"
                  value={body.value}
                  defaultChecked={filters.body_type.includes(body.value)}
                  className="peer sr-only"
                />
                <span className="rounded-full border border-stone bg-ivory px-3 py-1 font-body text-caption font-medium text-slate transition-colors hover:border-ink/40 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                  {body.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </details>

      <details open className="group border-b border-stone pb-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Price Range (KSh)</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <fieldset className="mt-4 flex flex-col gap-4">
          <legend className="sr-only">Price Range (KSh)</legend>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-sm border border-stone bg-ivory p-2">
              <span className="block font-body text-caption text-mist">Min</span>
              <span className="font-heading text-small font-semibold tabular-nums text-ink">
                {formatMillions(priceFrom)}
              </span>
            </div>
            <div className="rounded-sm border border-stone bg-ivory p-2">
              <span className="block font-body text-caption text-mist">Max</span>
              <span className="font-heading text-small font-semibold tabular-nums text-ink">
                {formatMillions(priceTo)}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${idPrefix}-min-price`}
                className="flex justify-between font-body text-caption text-slate"
              >
                <span>Minimum price</span>
                <span className="font-medium text-ink">{formatMillions(priceFrom)}</span>
              </label>
              <input
                id={`${idPrefix}-min-price`}
                type="range"
                name={priceFrom > priceMin ? "min_price" : undefined}
                min={priceMin}
                max={priceMax}
                step={priceStep}
                value={priceFrom}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setPriceFrom(Math.min(next, priceTo));
                }}
                aria-label="Minimum price in KSh"
                className={sliderClasses}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${idPrefix}-max-price`}
                className="flex justify-between font-body text-caption text-slate"
              >
                <span>Maximum price</span>
                <span className="font-medium text-ink">{formatMillions(priceTo)}</span>
              </label>
              <input
                id={`${idPrefix}-max-price`}
                type="range"
                name={priceTo < priceMax ? "max_price" : undefined}
                min={priceMin}
                max={priceMax}
                step={priceStep}
                value={priceTo}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setPriceTo(Math.max(next, priceFrom));
                }}
                aria-label="Maximum price in KSh"
                className={sliderClasses}
              />
            </div>
          </div>
        </fieldset>
      </details>

      <details open className="group border-b border-stone pb-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Year ({yearFrom} – {yearTo})</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <fieldset className="mt-4 flex flex-col gap-3">
          <legend className="sr-only">Year range</legend>
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${idPrefix}-year-from`}
              className="flex justify-between font-body text-caption text-slate"
            >
              <span>From year</span>
              <span className="font-medium tabular-nums text-ink">{yearFrom}</span>
            </label>
            <input
              id={`${idPrefix}-year-from`}
              type="range"
              name={yearFrom > yearMin ? "year_from" : undefined}
              min={yearMin}
              max={yearMax}
              value={yearFrom}
              onChange={(event) => {
                const next = Number(event.target.value);
                setYearFrom(Math.min(next, yearTo));
              }}
              aria-label="Year from"
              className={sliderClasses}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`${idPrefix}-year-to`}
              className="flex justify-between font-body text-caption text-slate"
            >
              <span>To year</span>
              <span className="font-medium tabular-nums text-ink">{yearTo}</span>
            </label>
            <input
              id={`${idPrefix}-year-to`}
              type="range"
              name={yearTo < yearMax ? "year_to" : undefined}
              min={yearMin}
              max={yearMax}
              value={yearTo}
              onChange={(event) => {
                const next = Number(event.target.value);
                setYearTo(Math.max(next, yearFrom));
              }}
              aria-label="Year to"
              className={sliderClasses}
            />
          </div>
        </fieldset>
      </details>

      <details open className="group border-b border-stone pb-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Specifications &amp; Status</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <div className="mt-2 flex flex-col gap-4">
          <FilterCheckboxGroup
            legend="Transmission"
            name="transmission"
            options={vehicleListFilterOptions.transmissions}
            selected={filters.transmission}
          />
          <FilterCheckboxGroup
            legend="Fuel Type"
            name="fuel"
            options={vehicleListFilterOptions.fuelCategories}
            selected={filters.fuel}
          />
          <FilterCheckboxGroup
            legend="Showroom Status"
            name="status"
            options={vehicleListFilterOptions.statuses}
            selected={filters.status}
          />
        </div>
      </details>

      <details open className="group pb-2">
        <summary className="flex cursor-pointer list-none items-center justify-between font-body text-eyebrow uppercase text-slate">
          <span>Exterior Colour</span>
          <ChevronDown
            aria-hidden="true"
            className="accordion-chevron size-5 text-slate transition-transform duration-200 ease-design group-open:rotate-180 motion-reduce:transition-none"
            strokeWidth={1.5}
          />
        </summary>
        <fieldset className="mt-4">
          <legend className="sr-only">Exterior Colour</legend>
          <div className="flex flex-wrap items-center gap-2">
            {vehicleListFilterOptions.colours.map((colour) => (
              <label
                key={colour.value}
                className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center"
              >
                <input
                  type="checkbox"
                  name="colour"
                  value={colour.value}
                  defaultChecked={filters.colour.includes(colour.value)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-6 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2",
                    colourSwatchStyles[colour.value as VehicleColourFamily],
                  )}
                />
                <span className="sr-only">{colour.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </details>

      <div className="sticky bottom-0 flex flex-col gap-3 border-t border-stone bg-white pt-4">
        <Button type="submit" variant="primary" className="w-full">
          Show {resultCount} vehicles
        </Button>
        <Link
          href="/vehicles"
          onClick={onSubmitted}
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "w-full gap-2",
          )}
        >
          <RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Clear All Filters
        </Link>
      </div>
    </form>
  );
}

export function VehicleFilterSidebar({
  filters,
  resultCount,
}: VehicleFilterSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerTitleId = useId();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const activeFilterCount =
    (filters.q ? 1 : 0) +
    (filters.make ? 1 : 0) +
    (filters.model ? 1 : 0) +
    filters.body_type.length +
    filters.status.length +
    filters.transmission.length +
    filters.fuel.length +
    filters.colour.length +
    (filters.min_price !== undefined || filters.max_price !== undefined ? 1 : 0) +
    (filters.year_from !== undefined || filters.year_to !== undefined ? 1 : 0);

  return (
    <aside aria-label="Vehicle filters" className="lg:sticky lg:top-24">
      {/* Mobile / tablet filter trigger bar + Clear All Filters */}
      <div className="flex items-center gap-3 lg:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-haspopup="dialog"
          onClick={() => setMobileOpen(true)}
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "flex-1 justify-center gap-2 bg-white",
          )}
        >
          <SlidersHorizontal aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span>Filters</span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 font-body text-caption text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
        <Link
          href="/vehicles"
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "gap-2 bg-white",
          )}
        >
          <RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span>Clear All Filters</span>
        </Link>
      </div>

      {/* Mobile full-height bottom-sheet drawer (DESIGN.md Section 4 & 10) */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={drawerTitleId}
          className="fixed inset-0 z-50 flex flex-col justify-end bg-ink/50 lg:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileOpen(false);
            }
          }}
        >
          <div className="flex max-h-screen w-full flex-col overflow-hidden rounded-t-lg border-t border-stone bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-stone px-4 py-4 sm:px-6">
              <div className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" className="size-5 text-ink" strokeWidth={1.5} />
                <h2 id={drawerTitleId} className="font-heading text-h3 text-ink">
                  Filters
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileOpen(false)}
                className={buttonVariants({ variant: "iconLight", size: "icon" })}
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <FilterFormContent
                filters={filters}
                resultCount={resultCount}
                idPrefix="mobile"
                onSubmitted={() => setMobileOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Desktop sleek collapsible sticky sidebar */}
      <div className="hidden rounded-md border border-stone bg-white p-6 shadow-sm lg:block">
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-stone pb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal aria-hidden="true" className="size-5 text-ink" strokeWidth={1.5} />
            <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">Filters</h2>
          </div>
          <Link
            href="/vehicles"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-stone bg-ivory px-3 py-1 font-body text-caption font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            <RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.5} />
            Clear All Filters
          </Link>
        </div>

        <FilterFormContent
          filters={filters}
          resultCount={resultCount}
          idPrefix="desktop"
        />
      </div>
    </aside>
  );
}
