"use client";

import type { RefObject } from "react";
import { cn } from "@/lib/utils";

const categories = ["purchase", "shipping", "duty", "clearing", "prep"] as const;
const inputClasses =
  "h-11 w-full rounded-sm border border-stone bg-white px-3 font-body text-small text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const labelClasses = "font-body text-small font-medium text-ink";

export type CostingFieldErrors = Record<string, string[]>;

function FieldError({ messages, id }: { messages?: string[]; id: string }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="font-body text-caption text-danger">
      {messages[0]}
    </p>
  );
}

export function CostingItemFields({
  fieldErrors,
  vehicleInputRef,
}: {
  fieldErrors: CostingFieldErrors;
  vehicleInputRef: RefObject<HTMLInputElement>;
}) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="costing-vehicle-id" className={labelClasses}>
          Vehicle ID
        </label>
        <input
          ref={vehicleInputRef}
          id="costing-vehicle-id"
          name="vehicleId"
          type="text"
          required
          aria-required="true"
          aria-invalid={fieldErrors.vehicleId?.length ? true : undefined}
          aria-describedby={
            fieldErrors.vehicleId?.length ? "costing-vehicle-id-error" : undefined
          }
          className={cn(
            inputClasses,
            fieldErrors.vehicleId?.length && "border-danger",
          )}
        />
        <FieldError
          messages={fieldErrors.vehicleId}
          id="costing-vehicle-id-error"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="costing-category" className={labelClasses}>
          Category
        </label>
        <select
          id="costing-category"
          name="category"
          required
          aria-required="true"
          aria-invalid={fieldErrors.category?.length ? true : undefined}
          aria-describedby={
            fieldErrors.category?.length ? "costing-category-error" : undefined
          }
          className={cn(
            inputClasses,
            fieldErrors.category?.length && "border-danger",
          )}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <FieldError
          messages={fieldErrors.category}
          id="costing-category-error"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="costing-description" className={labelClasses}>
          Description
        </label>
        <input
          id="costing-description"
          name="description"
          type="text"
          required
          aria-required="true"
          aria-invalid={fieldErrors.description?.length ? true : undefined}
          aria-describedby={
            fieldErrors.description?.length
              ? "costing-description-error"
              : undefined
          }
          className={cn(
            inputClasses,
            fieldErrors.description?.length && "border-danger",
          )}
        />
        <FieldError
          messages={fieldErrors.description}
          id="costing-description-error"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="costing-amount" className={labelClasses}>
          Amount (KES)
        </label>
        <input
          id="costing-amount"
          name="amount"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          required
          aria-required="true"
          aria-invalid={fieldErrors.amount?.length ? true : undefined}
          aria-describedby={
            fieldErrors.amount?.length ? "costing-amount-error" : undefined
          }
          className={cn(
            inputClasses,
            fieldErrors.amount?.length && "border-danger",
          )}
        />
        <FieldError
          messages={fieldErrors.amount}
          id="costing-amount-error"
        />
      </div>

      <label
        htmlFor="costing-paid"
        className="flex min-h-11 items-center gap-3 font-body text-small text-ink"
      >
        <input
          id="costing-paid"
          name="paid"
          type="checkbox"
          className="size-4 rounded border-stone accent-ink"
        />
        Paid
      </label>
    </>
  );
}
