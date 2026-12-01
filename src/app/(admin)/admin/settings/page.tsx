import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, History, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { SettingsFacilitySection } from "@/features/admin/components/settings-facility-section";
import { SettingsHubGrid } from "@/features/admin/components/settings-hub-grid";
import { SettingsQuickStats } from "@/features/admin/components/settings-quick-stats";
import { SettingsTelemetrySection } from "@/features/admin/components/settings-telemetry-section";
import { siteConfig } from "@/config/site";
import { requireFinanceStaff } from '../_auth';

export const metadata: Metadata = {
  title: "System Settings",
  description:
    "Dealership infrastructure, payment routing, role permissions, notification pipelines and enterprise integrations for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen F — Settings hub. Server Component with the
// shared admin shell: status ribbon, the editorial header banner with its
// quick stats, the 3x2 category card grid, the facility profiles section and
// the platform health panel (docs/design/admin-settings-main.json). The hub is
// static navigation: every card routes through next/link, the Payments card
// reaches the built sub-screen at /admin/settings/payments, and the remaining
// category routes are stubs until their sub-screens are generated (see the
// TODOs in features/admin/components/settings-hub-mocks.ts). The design's
// hidden JS-driven audit drawer and export modal stay out of this static page;
// their trigger buttons are presentational. Business contact values come from
// src/config/site.ts placeholders.

export default async function AdminSettingsPage() {
  await requireFinanceStaff();

  return (
    <AdminShell current="/admin/settings">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 font-body text-small text-slate"
        >
          <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
            Admin
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span>System</span>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span className="font-medium text-ink">Settings</span>
        </nav>

        <p className="inline-flex flex-wrap items-center gap-3 rounded-full border border-stone bg-white px-3 py-1.5 shadow-sm">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          <span className="font-body text-eyebrow uppercase text-slate">
            All Services Nominal <span className="mx-1 text-stone">|</span> eTIMS v2 Active{" "}
            <span className="mx-1 text-stone">|</span> Stanbic Bridge Online
          </span>
          <span className="rounded-sm bg-champagne-tint px-2 py-0.5 font-body text-caption font-semibold text-champagne-dark">
            KE-OPS-01
          </span>
        </p>
      </div>

      <section
        aria-label="Settings overview"
        className="relative mb-12 overflow-hidden rounded-md border border-stone bg-white p-6 shadow-sm md:p-8"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-champagne-tint/40 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-64 bg-stone/20 blur-2xl"
        />

        <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-sm border border-champagne/30 bg-ink px-2 py-0.5 font-body text-eyebrow uppercase text-champagne">
                Control Plane
              </span>
              <span className="font-body text-caption text-mist">{siteConfig.name}</span>
            </div>
            <h1 className="mb-2 font-heading text-h1 lg:text-h1-lg tracking-tight text-ink">
              System Settings
            </h1>
            <p className="max-w-xl font-body text-body-l text-slate">
              Configure dealership infrastructure, payment routing, role permissions, notification
              pipelines, and enterprise integrations across Kenyan operations.
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-80">
              <label htmlFor="settings-search" className="sr-only">
                Search settings
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-mist"
                strokeWidth={1.5}
              />
              <input
                id="settings-search"
                type="search"
                placeholder="Search settings, APIs, staff roles..."
                className="h-12 w-full rounded-sm border border-stone bg-ivory pl-10 pr-12 font-body text-small text-ink shadow-sm placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm border border-stone bg-white px-1.5 font-body text-caption text-slate"
              >
                ⌘K
              </span>
            </div>
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-stone bg-ivory px-6 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <History aria-hidden="true" className="size-5" strokeWidth={1.5} />
              Audit Log
            </button>
          </div>
        </div>

        <SettingsQuickStats />
      </section>

      <SettingsHubGrid />

      <SettingsFacilitySection />

      <SettingsTelemetrySection />
    </AdminShell>
  );
}
