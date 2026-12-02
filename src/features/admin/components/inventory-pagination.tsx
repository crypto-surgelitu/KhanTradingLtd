import { ChevronLeft, ChevronRight } from "lucide-react";
import { inventoryPageSizeOptions } from "@/features/admin/mocks";

// DESIGN.md Screen C pagination: result range, page-size selector and the
// previous / numbered / next controls. Range and page numbers come from the
// live inventory query; navigation stays presentational until URL paging
// lands (docs/TASKS.md).

type InventoryPaginationProps = {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
};

/** First, last and neighbouring page numbers with ellipsis gaps. */
function pageItems(page: number, pageCount: number): (number | "ellipsis")[] {
  const wanted = [1, page - 1, page, page + 1, pageCount]
    .filter((value, index, all) => all.indexOf(value) === index)
    .filter((value) => value >= 1 && value <= pageCount)
    .sort((a, b) => a - b);
  const items: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const value of wanted) {
    if (previous !== 0 && value - previous > 1) items.push("ellipsis");
    items.push(value);
    previous = value;
  }
  return items;
}

const pageButtonClasses =
  "flex h-11 w-11 items-center justify-center rounded-sm border border-stone bg-white font-body text-small font-medium text-ink transition-colors hover:bg-stone/30";
const stepButtonClasses =
  "flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-small font-medium text-ink transition-colors hover:bg-stone/30";
const disabledStepButtonClasses =
  "flex h-11 items-center gap-2 rounded-sm border border-stone bg-white px-4 font-body text-small font-medium text-mist";

export function InventoryPagination({
  page,
  pageCount,
  total,
  pageSize,
}: InventoryPaginationProps) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-body text-small text-slate">
          Showing <span className="font-medium text-ink">{from} to {to}</span> of{" "}
          <span className="font-medium text-ink">{total}</span> vehicles
        </p>
        <label htmlFor="inventory-page-size" className="font-body text-small text-slate">
          Show
        </label>
        <select
          id="inventory-page-size"
          defaultValue={inventoryPageSizeOptions[0]}
          className="h-11 rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {inventoryPageSizeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          className={page <= 1 ? disabledStepButtonClasses : stepButtonClasses}
        >
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
          Previous
        </button>
        {pageItems(page, pageCount).map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="flex h-11 w-8 items-center justify-center font-body text-small text-slate"
            >
              ...
            </span>
          ) : item === page ? (
            <button
              key={item}
              type="button"
              aria-current="page"
              className="flex h-11 w-11 items-center justify-center rounded-sm border border-ink bg-ink font-body text-small font-semibold text-white shadow-sm"
            >
              {item}
            </button>
          ) : (
            <button key={item} type="button" className={pageButtonClasses}>
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          disabled={page >= pageCount}
          className={page >= pageCount ? disabledStepButtonClasses : stepButtonClasses}
        >
          Next
          <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </nav>
    </div>
  );
}
