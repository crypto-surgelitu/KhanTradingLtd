"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

// Searchable picker (combobox) for admin forms: type-ahead input, an
// absolute results list, and a hidden input carrying the selected record id
// (the form payload reads `name`). Rows reuse the admin menu item classes
// (deal-header-actions.tsx dropdown). Search runs after 2 characters with a
// short debounce and a latest-request guard; the server action passed as
// `search` is the staff-checked picker query (Phase B3 contracts). Selection
// only — free-text ids are not accepted because the search contracts match
// names, phones, emails, makes, models and years, not raw ids.

export type PickerOption = { id: string; label: string };

type SearchPickerProps = {
  id: string;
  name: string;
  required?: boolean;
  placeholder?: string;
  className: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  search: (query: string) => Promise<PickerOption[]>;
};

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

export function SearchPicker({
  id,
  name,
  required,
  placeholder,
  className,
  ariaInvalid,
  ariaDescribedBy,
  search,
}: SearchPickerProps) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<PickerOption[]>([]);
  const [open, setOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selected, setSelected] = useState<PickerOption | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_CHARS) {
      setOptions([]);
      setSearched(false);
      setActiveIndex(-1);
      return;
    }

    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const timer = setTimeout(() => {
      void search(trimmed)
        .then((results) => {
          // Ignore stale responses when the user kept typing.
          if (requestRef.current !== requestId) return;
          setOptions(results);
          setSearched(true);
          setActiveIndex(-1);
          setOpen(true);
        })
        .catch(() => {
          if (requestRef.current !== requestId) return;
          setOptions([]);
          setSearched(true);
          setOpen(true);
        });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
    // `search` is a stable server-action reference from the server page.
  }, [query, search]);

  function select(option: PickerOption) {
    setSelected(option);
    setQuery(option.label);
    setOpen(false);
    setOptions([]);
    setSearched(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!open || options.length === 0) return;
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + delta + options.length) % options.length);
      return;
    }
    if (event.key === "Enter" && open && activeIndex >= 0) {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) select(option);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-autocomplete="list"
        autoComplete="off"
        required={required}
        placeholder={placeholder}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          // Editing the text invalidates the previous selection.
          setSelected(null);
        }}
        onFocus={() => {
          if (options.length > 0 || searched) setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={className}
      />
      {open ? (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={placeholder ?? "Search results"}
          className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-md bg-white py-1 shadow-lg ring-1 ring-stone"
        >
          {options.length === 0 ? (
            <li className="px-4 py-2.5 font-body text-small text-mist">
              {searched ? "No matches." : "Searching..."}
            </li>
          ) : (
            options.map((option, index) => (
              <li key={option.id} role="option" aria-selected={index === activeIndex}>
                <button
                  type="button"
                  // Keep focus on the input so the listbox close-on-blur does
                  // not race the selection click.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(option)}
                  tabIndex={-1}
                  className={`flex w-full items-center gap-2 px-4 py-2.5 text-left font-body text-small transition-colors hover:bg-stone/40 ${
                    index === activeIndex ? "bg-stone/40 text-ink" : "text-ink"
                  }`}
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
