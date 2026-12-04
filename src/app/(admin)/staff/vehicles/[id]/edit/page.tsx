import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Copy, ExternalLink, History, Warehouse } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { buttonVariants } from "@/components/ui/button";
import { EditVehicleBasicPane } from "@/features/admin/components/edit-vehicle-basic-pane";
import { EditVehicleMediaManager } from "@/features/admin/components/edit-vehicle-media-manager";
import { EditVehiclePricingPane } from "@/features/admin/components/edit-vehicle-pricing-pane";
import { EditVehicleSaveBar } from "@/features/admin/components/edit-vehicle-save-bar";
import { EditVehicleSpecsPane } from "@/features/admin/components/edit-vehicle-specs-pane";
import { EditVehicleTabs } from "@/features/admin/components/edit-vehicle-tabs";
import { EditVehicleVisibilityToggles } from "@/features/admin/components/edit-vehicle-visibility-toggles";
import { editVehicle } from "@/features/admin/mocks";
import { requireStaff } from '../../../_auth';

export const metadata: Metadata = {
  title: "Edit Vehicle",
  description: "Edit an existing inventory listing for KHANS TRADING Ltd.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen D — Add / Edit Vehicle (edit variant),
// built from docs/design/admin-edit-vehicle.json. Server Component inside the
// shared AdminShell; all interactivity (tab switching, form field state, image
// upload/delete UI, save/cancel loading state) lives in the small client
// leaves under features/admin/components/. The form is pre-filled from the
// labelled SAMPLE mock in features/admin/mocks.ts and is presentational only —
// TODO(KHANS TRADING Ltd / backend): wire the update to the vehicle update
// server action in features/vehicles/actions.ts (docs/TASKS.md).

export default async function AdminEditVehiclePage() {
  await requireStaff();

  return (
    <AdminShell current="/staff/inventory">
      <div className="flex flex-col gap-6 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 font-body text-caption text-slate">
            <Link href="/staff/inventory" className="flex items-center gap-1 transition-colors hover:text-ink">
              <Warehouse aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
              Stock
            </Link>
            <span aria-hidden="true" className="text-mist">/</span>
            <Link href="/staff/inventory" className="transition-colors hover:text-ink">
              Inventory
            </Link>
            <span aria-hidden="true" className="text-mist">/</span>
            <span className="font-medium text-ink">Edit Vehicle: {editVehicle.title}</span>
            <span className="ml-1 rounded-sm bg-stone/60 px-1.5 py-0.5 font-body text-eyebrow uppercase text-slate">
              {editVehicle.ref}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 font-body text-caption text-success">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              {editVehicle.statusLabel}
            </span>
            <Link
              href="/vehicles"
              target="_blank"
              className={buttonVariants({ variant: "secondary", className: "min-h-11 gap-1.5 border-stone bg-white px-3.5 hover:bg-stone/60 hover:text-ink" })}
            >
              <ExternalLink aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
              Preview Live
            </Link>
            <button
              type="button"
              className="flex min-h-11 items-center gap-1 rounded-sm border border-stone bg-white px-3 font-body text-button text-ink shadow-sm transition-colors hover:bg-stone/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Copy aria-hidden="true" className="size-4 text-slate" strokeWidth={1.5} />
              Duplicate
            </button>
            <button
              type="button"
              className="flex min-h-11 items-center gap-1 rounded-sm bg-stone/60 px-3.5 font-body text-button text-slate transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Mark as Sold
            </button>
          </div>
        </div>

        {/* Master vehicle summary card */}
        <section
          aria-label="Vehicle summary"
          className="flex flex-col gap-6 rounded-md bg-white p-6 shadow-sm xl:flex-row xl:items-center xl:justify-between"
        >
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-md bg-stone/40 sm:h-24 sm:w-36">
              <Image
                src={editVehicle.heroImage}
                alt={editVehicle.heroAlt}
                fill
                sizes="(min-width: 640px) 144px, 112px"
                className="object-cover"
              />
              <span className="absolute left-1.5 top-1.5 rounded-sm bg-ink/80 px-1.5 py-0.5 font-body text-eyebrow uppercase text-champagne">
                {editVehicle.stockId}
              </span>
            </div>
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-h3 text-ink lg:text-h3-lg">{editVehicle.title}</h1>
                <span className="rounded-sm bg-champagne-tint px-2 py-0.5 font-body text-eyebrow uppercase text-champagne-dark">
                  {editVehicle.badge}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-caption text-slate">
                <span>
                  VIN: <span className="font-medium text-ink">{editVehicle.vin}</span>
                </span>
                <span aria-hidden="true" className="text-stone">•</span>
                <span>
                  Reg: <span className="font-medium text-ink">{editVehicle.reg}</span>
                </span>
                <span aria-hidden="true" className="text-stone">•</span>
                <span>
                  Stock ID: <span className="font-medium text-ink">{editVehicle.stockId}</span>
                </span>
                <span aria-hidden="true" className="text-stone">•</span>
                <span className="flex items-center gap-1 text-mist">
                  <History aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  {editVehicle.updatedNote}
                </span>
              </div>
            </div>
          </div>

          <EditVehicleVisibilityToggles />
        </section>

        {/* Tabbed editing form (pre-filled) */}
        <EditVehicleTabs
          basic={<EditVehicleBasicPane />}
          pricing={<EditVehiclePricingPane />}
          specifications={<EditVehicleSpecsPane />}
          images={<EditVehicleMediaManager />}
          footer={<EditVehicleSaveBar />}
        />
      </div>
    </AdminShell>
  );
}
