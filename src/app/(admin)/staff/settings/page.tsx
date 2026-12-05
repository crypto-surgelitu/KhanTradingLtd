import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { BusinessSettingsForm } from "@/features/admin/components/business-settings-form";
import { getSettings } from "@/features/admin/queries";
import { siteConfig } from "@/config/site";
import { requireFinanceStaff } from '../_auth';

export const metadata: Metadata = {
  title: "System Settings",
  description:
    "Admin settings and configuration status for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  await requireFinanceStaff();
  const settings = await getSettings();

  return (
    <AdminShell current="/staff/settings">
      <div className="pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 font-body text-small text-slate"
        >
          <Link href="/staff/dashboard" className="transition-colors hover:text-ink">
            Admin
          </Link>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span>System</span>
          <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
          <span className="font-medium text-ink">Settings</span>
        </nav>
      </div>

      <section
        aria-labelledby="settings-heading"
        className="rounded-md border border-stone bg-white p-6 shadow-sm md:p-8"
      >
        <p className="font-body text-eyebrow uppercase text-champagne-dark">{siteConfig.name}</p>
        <h1 id="settings-heading" className="mt-2 font-heading text-h1 lg:text-h1-lg">
          System Settings
        </h1>
        <BusinessSettingsForm settings={settings} />
      </section>
    </AdminShell>
  );
}
