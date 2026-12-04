"use client";

import { useState } from "react";
import { ShipmentBoard } from "@/features/admin/components/shipment-board";
import { ShipmentListTable } from "@/features/admin/components/shipment-list-table";
import { ShipmentToolbar } from "@/features/admin/components/shipment-toolbar";
import type { ShipmentColumn, ShipmentListRow } from "@/features/admin/mocks";

// Client leaf owning the interactive state of the shipments workspace
// (DESIGN.md Section 8, Admin Screen M): Board / List view switch, the
// "Delayed Only" quick filter and the selected shipment card. Board columns
// and list rows come from the page's shipment queries; selection is visual only.

export function ShipmentExplorer({
  columns,
  listRows,
}: {
  columns: ShipmentColumn[];
  listRows: ShipmentListRow[];
}) {
  const [view, setView] = useState<"board" | "list">("board");
  const [selectedId, setSelectedId] = useState<string>("");
  const [delayedOnly, setDelayedOnly] = useState(false);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <ShipmentToolbar
        view={view}
        onViewChange={setView}
        delayedOnly={delayedOnly}
        onDelayedToggle={() => setDelayedOnly((value) => !value)}
      />
      {view === "board" ? (
        columns.length === 0 ? (
          <p className="rounded-md border border-stone bg-white p-6 font-body text-small text-slate">
            No shipment records found.
          </p>
        ) : (
          <ShipmentBoard columns={columns} selectedId={selectedId} onSelect={setSelectedId} />
        )
      ) : (
        <ShipmentListTable rows={listRows} />
      )}
    </div>
  );
}
