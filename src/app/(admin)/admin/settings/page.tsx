import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { siteConfig } from "@/config/site";
import { requireFinanceStaff } from '../_auth';

export const metadata: Metadata = {
  title: "System Settings",
  description:
    "Admin settings and configuration status for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// Settings data is not connected on this screen yet; present that state
// instead of showing sample system and dealership values.

export default async function AdminSettingsPage() {
  await requireFinanceStaff();

  return (
    <AdminShell current="/admin/settings">
      <div className="pb-6">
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
      </div>

      <section
        aria-label="Settings configuration status"
        className="rounded-md border border-stone bg-white p-6 shadow-sm md:p-8"
      >
        <p className="font-body text-eyebrow uppercase text-champagne-dark">{siteConfig.name}</p>
        <h1 className="mt-2 font-heading text-h1 lg:text-h1-lg">System Settings</h1>
        <div className="mt-6 rounded-sm border border-stone bg-ivory p-4">
          <p className="font-body text-small font-semibold text-ink">Configuration pending</p>
          <p className="mt-1 font-body text-small text-slate">
            Settings data and controls are not connected on this screen yet.
          </p>
        </div>
      </section>
    </AdminShell>
  );
}
