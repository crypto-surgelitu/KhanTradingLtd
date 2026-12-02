import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/admin-shell";
import { InventoryBulkBar } from "@/features/admin/components/inventory-bulk-bar";
import { InventoryPagination } from "@/features/admin/components/inventory-pagination";
import { InventoryTable } from "@/features/admin/components/inventory-table";
import { InventoryToolbar } from "@/features/admin/components/inventory-toolbar";
import { getAdminInventory } from "@/features/admin/queries";
import { requireStaff } from '../_auth';

export const metadata: Metadata = {
  title: "Inventory",
  description: "Dealership fleet inventory management for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen C — Inventory. Server Component with the
// shared admin shell; rows come from the live DB via getAdminInventory
// (src/features/admin/queries.ts, staff-checked per AGENTS.md Section 8).
// Interactive leaves: InventoryBulkBar (selection actions + deletion dialog).

export default async function AdminInventoryPage() {
  await requireStaff();

  const { items, total, page, pageCount, limit, summary } = await getAdminInventory();

  return (
    <AdminShell current="/admin/inventory">
      <section aria-label="Inventory" className="flex flex-col gap-6 pb-12">
        <InventoryToolbar summary={summary} />
        <InventoryBulkBar />
        <InventoryTable rows={items} />
        <InventoryPagination
          page={page}
          pageCount={pageCount}
          total={total}
          pageSize={limit}
        />
      </section>
    </AdminShell>
  );
}
