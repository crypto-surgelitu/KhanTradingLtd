"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared presentational field helpers for the Admin Edit Vehicle screen
// (docs/design/admin-edit-vehicle.json). No submit logic here — see the
// TODO(KHANS TRADING Ltd / backend) marker in edit-vehicle-save-bar.tsx.

export const editInputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-small text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export const editLabelClasses = "font-body text-small font-medium text-ink";

export function EditSection({
  legend,
  sectionLabel,
  description,
  children,
  className,
}: {
  legend: string;
  sectionLabel: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={cn("flex flex-col gap-6 rounded-md bg-white p-6 shadow-sm lg:p-8", className)}>
      <legend className="flex w-full flex-wrap items-baseline justify-between gap-2 font-heading text-h3 text-ink lg:text-h3-lg">
        <span>{legend}</span>
        <span className="font-body text-eyebrow uppercase text-champagne-dark">{sectionLabel}</span>
      </legend>
      <p className="border-b border-stone pb-4 font-body text-small text-slate">{description}</p>
      {children}
    </fieldset>
  );
}

export function EditField({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className={editLabelClasses}>
        {label}
      </label>
      {children}
      {hint ? <span className="font-body text-caption text-mist">{hint}</span> : null}
    </div>
  );
}

export function EditSelect({
  label,
  id,
  options,
  defaultValue,
  className,
}: {
  label: string;
  id: string;
  options: readonly string[];
  defaultValue?: string;
  className?: string;
}) {
  return (
    <EditField label={label} htmlFor={id} className={className}>
      <div className="relative">
        <select
          id={id}
          name={id}
          defaultValue={defaultValue}
          className={cn(editInputClasses, "appearance-none pr-10")}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
          strokeWidth={1.5}
        />
      </div>
    </EditField>
  );
}
