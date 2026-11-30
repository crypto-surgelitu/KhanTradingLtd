"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatCurrency } from "@/lib/format";
import { sampleVehicles, vehicleListEntries } from "@/features/vehicles/mocks";

// TODO(vehicles-search): replace client-side filtering over mock vehicle arrays
// with a debounced server query / server action against src/features/vehicles/queries.ts
// once the Supabase search endpoint and full-text index land.

type SearchCatalogItem = {
  slug: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  price: number;
  status: (typeof sampleVehicles)[number]["status"];
  image: string;
  imageAlt: string;
  fuelType: string;
  transmission: string;
  bodyType?: string;
};

const SEARCH_CATALOG: readonly SearchCatalogItem[] = (() => {
  const map = new Map<string, SearchCatalogItem>();
  for (const item of vehicleListEntries) {
    map.set(item.slug, {
      slug: item.slug,
      make: item.make,
      model: item.model,
      trim: item.trim,
      year: item.year,
      price: item.price,
      status: item.status,
      image: item.image,
      imageAlt: item.imageAlt,
      fuelType: item.fuelType,
      transmission: item.transmission,
      bodyType: item.bodyType,
    });
  }
  for (const item of sampleVehicles) {
    if (!map.has(item.slug)) {
      map.set(item.slug, {
        slug: item.slug,
        make: item.make,
        model: item.model,
        trim: item.trim,
        year: item.year,
        price: item.price,
        status: item.status,
        image: item.image,
        imageAlt: item.imageAlt,
        fuelType: item.fuelType,
        transmission: item.transmission,
      });
    }
  }
  return Array.from(map.values());
})();

type HeaderSearchModalProps = {
  dark?: boolean;
};

export function HeaderSearchModal({ dark = false }: HeaderSearchModalProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const titleId = useId();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const trimmedQuery = query.trim();

  const filteredVehicles = useMemo(() => {
    // TODO(vehicles-search): wire to server-side vehicle search query when backend is ready.
    if (!trimmedQuery) return SEARCH_CATALOG.slice(0, 6);
    const terms = trimmedQuery.toLowerCase().split(/\s+/).filter(Boolean);
    return SEARCH_CATALOG.filter((vehicle) => {
      const haystack = [
        vehicle.make,
        vehicle.model,
        vehicle.trim,
        String(vehicle.year),
        vehicle.fuelType,
        vehicle.transmission,
        vehicle.bodyType ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [trimmedQuery]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (trimmedQuery) {
      params.set("q", trimmedQuery);
    }
    const target = params.toString() ? `/vehicles?${params.toString()}` : "/vehicles";
    setOpen(false);
    router.push(target);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Search vehicles"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={buttonVariants({
          variant: dark ? "iconDark" : "iconLight",
          size: "icon",
        })}
      >
        <Search aria-hidden="true" className="size-5" strokeWidth={1.5} />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 pt-16 sm:p-6 sm:pt-20"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-stone bg-white text-ink shadow-lg">
            <div className="flex items-center justify-between border-b border-stone px-4 py-3 sm:px-6">
              <h2 id={titleId} className="font-heading text-h3 text-ink">
                Search vehicles
              </h2>
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setOpen(false)}
                className={buttonVariants({ variant: "iconLight", size: "icon" })}
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="border-b border-stone p-4 sm:px-6">
              <label htmlFor={inputId} className="mb-2 block font-body text-small font-medium text-ink">
                Make, model, year or fuel type
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-mist"
                    strokeWidth={1.5}
                  />
                  <input
                    ref={inputRef}
                    id={inputId}
                    type="search"
                    name="q"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="e.g. Prado, Defender, 2021, Diesel"
                    className="h-12 w-full rounded-sm border border-stone bg-white pr-4 pl-10 font-body text-body text-ink placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  />
                </div>
                <button
                  type="submit"
                  className={buttonVariants({ variant: "primary" }) + " shrink-0 gap-2"}
                >
                  <span>View results</span>
                  <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
                </button>
              </div>
            </form>

            <div className="max-h-96 overflow-y-auto p-4 sm:px-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-body text-caption font-semibold uppercase tracking-wider text-slate">
                  {trimmedQuery
                    ? `Matching vehicles (${filteredVehicles.length})`
                    : "Popular showroom vehicles"}
                </p>
                <Link
                  href={trimmedQuery ? `/vehicles?q=${encodeURIComponent(trimmedQuery)}` : "/vehicles"}
                  onClick={() => setOpen(false)}
                  className="font-body text-small font-medium text-ink underline decoration-champagne underline-offset-4 transition-colors hover:text-champagne-dark"
                >
                  Browse full inventory
                </Link>
              </div>

              {filteredVehicles.length === 0 ? (
                <div className="flex flex-col items-center rounded-md border border-stone bg-ivory p-8 text-center shadow-sm">
                  <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-champagne/30 bg-champagne-tint/60 text-champagne-dark">
                    <Search aria-hidden="true" className="size-6 text-champagne-dark" strokeWidth={1.5} />
                  </div>
                  <p className="font-heading text-h3 text-ink">
                    No vehicles matched your search criteria.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className={buttonVariants({ variant: "secondary" })}
                    >
                      Clear search
                    </button>
                    <Link
                      href="/request-vehicle"
                      onClick={() => setOpen(false)}
                      className={buttonVariants({ variant: "primary" })}
                    >
                      Request a vehicle
                    </Link>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-stone">
                  {filteredVehicles.map((vehicle) => (
                    <li key={vehicle.slug}>
                      <Link
                        href={`/vehicles/${vehicle.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-4 py-3 transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-sm bg-ivory">
                          <Image
                            src={vehicle.image}
                            alt={vehicle.imageAlt}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-heading text-body font-medium text-ink">
                              {vehicle.year} {vehicle.make} {vehicle.model}
                            </p>
                            <StatusBadge status={vehicle.status} />
                          </div>
                          <p className="truncate font-body text-small text-slate">
                            {vehicle.trim} · {vehicle.transmission} · {vehicle.fuelType}
                          </p>
                        </div>
                        <p className="shrink-0 font-heading text-body font-semibold tabular-nums text-ink">
                          {formatCurrency(vehicle.price)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
