"use client";

import { useEffect, useId, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Lock, SlidersHorizontal, Target, X } from "lucide-react";

// DESIGN.md Section 6, Screen 12B — the export's "Cookie Preferences" modal,
// opened by the two "Manage Preferences" triggers on the Cookie Policy page.
// Isolated here as the page's only client leaf (AGENTS.md Section 7). SAMPLE
// descriptions and identifiers are the export's own wording.

type ConsentRow = {
  id: "analytics" | "marketing";
  title: string;
  body: string;
  identifiers: string;
  icon: LucideIcon;
  iconClassName: string;
};

const consentRows: ConsentRow[] = [
  {
    id: "analytics",
    title: "Analytics & Performance",
    body: "Help us understand how prospective buyers navigate vehicle listings and improve page load speeds. All data is aggregated and anonymized.",
    identifiers: "Identifiers: _ga_khans, _gid",
    icon: BarChart3,
    iconClassName: "text-info",
  },
  {
    id: "marketing",
    title: "Marketing & Retargeting",
    body: "Allow us to display relevant vehicle recommendations and showroom announcements across partner platforms based on your browsing interests.",
    identifiers: "Identifiers: _fbp_partner",
    icon: Target,
    iconClassName: "text-warning",
  },
];

type CookiePreferencesButtonProps = {
  label: string;
  className?: string;
};

export function CookiePreferencesButton({
  label,
  className,
}: CookiePreferencesButtonProps) {
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const dialogId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-ink px-6 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
        }
      >
        <SlidersHorizontal aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
        <span>{label}</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/50 p-4 sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogId}
            className="my-8 w-full max-w-2xl overflow-hidden rounded-lg bg-white shadow-lg"
          >
            <div className="flex items-start justify-between gap-4 p-6 sm:p-8">
              <div>
                <span className="mb-1 block font-body text-eyebrow uppercase text-champagne-dark">
                  Privacy Governance
                </span>
                <h2 id={dialogId} className="font-heading text-h3 lg:text-h3-lg text-ink">
                  Cookie Preferences
                </h2>
                <p className="max-w-lg pt-3 font-body text-small text-slate">
                  Choose which cookies you allow us to use. Essential cookies
                  are required for the website to function properly and cannot
                  be deactivated under Kenya ODPC compliance guidelines.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close cookie preferences"
                onClick={() => setOpen(false)}
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-stone bg-white text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex flex-col gap-6 bg-ivory p-6 sm:p-8">
              <div className="flex flex-col gap-3 rounded-md bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-2.5">
                    <Lock aria-hidden="true" className="size-5 text-ink" strokeWidth={1.5} />
                    <h3 className="font-body text-body font-semibold text-ink">
                      Strictly Necessary Cookies
                    </h3>
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-champagne-tint px-2.5 py-1 font-body text-caption text-champagne-dark">
                    Always Active
                  </span>
                </div>
                <p className="font-body text-small text-slate">
                  Essential for core site functions, secure vehicle reservation
                  workflows, and authenticated access. These cannot be disabled.
                </p>
                <p className="flex flex-wrap items-center justify-between gap-2 font-body text-caption text-mist">
                  <span>Identifiers: khans_session_id, khans_consent</span>
                  <span className="font-semibold text-slate">Permanent requirement</span>
                </p>
              </div>

              {consentRows.map((row) => {
                const checked = row.id === "analytics" ? analytics : marketing;
                return (
                  <div key={row.id} className="flex flex-col gap-3 rounded-md bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-2.5">
                        <row.icon aria-hidden="true" className={`size-5 ${row.iconClassName}`} strokeWidth={1.5} />
                        <h3 className="font-body text-body font-semibold text-ink">{row.title}</h3>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        aria-label={`${row.title} cookies`}
                        onClick={() => {
                          if (row.id === "analytics") setAnalytics(!analytics);
                          if (row.id === "marketing") setMarketing(!marketing);
                        }}
                        className={`flex h-6 w-12 shrink-0 items-center rounded-full border px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                          checked ? "border-ink bg-ink" : "border-stone bg-white"
                        }`}
                      >
                        <span
                          className={`size-5 rounded-full transition-transform ${
                            checked ? "translate-x-6 bg-white" : "translate-x-0 bg-mist"
                          }`}
                        />
                      </button>
                    </div>
                    <p className="font-body text-small text-slate">{row.body}</p>
                    <p className="flex flex-wrap items-center justify-between gap-2 font-body text-caption text-mist">
                      <span>{row.identifiers}</span>
                      <span className={checked ? "font-medium text-ink" : "font-medium text-slate"}>
                        Status: {checked ? "Consented" : "Disabled"}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-between gap-4 p-6 sm:flex-row sm:p-8">
              <p className="order-2 font-body text-caption text-mist sm:order-1">
                Preferences are saved for 12 months.
              </p>
              <div className="order-1 flex w-full items-center gap-3 sm:order-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setAnalytics(false);
                    setMarketing(false);
                    setOpen(false);
                  }}
                  className="h-12 flex-1 rounded-sm border border-ink bg-transparent px-5 font-body text-button text-ink transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98 sm:flex-none"
                >
                  Reject Non-Essential
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-12 flex-1 rounded-sm bg-ink px-6 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98 sm:flex-none"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
