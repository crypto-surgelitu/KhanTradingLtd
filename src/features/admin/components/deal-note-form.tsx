"use client";

import { useState } from "react";

// Quick internal note box for the Admin Deal Detail activity timeline (export:
// textarea + "Notify advisor via WhatsApp" checkbox + Add Note with a brief
// "Saved!" confirmation state). Client leaf for the input state only.
// TODO(KHANS TRADING Ltd / backend): post notes through the deal update
// server action in features/deals/actions.ts (docs/TASKS.md) — nothing is
// stored anywhere yet.

export function DealNoteForm() {
  const [note, setNote] = useState("");
  const [notifyAdvisor, setNotifyAdvisor] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  function handleAddNote() {
    if (note.trim().length === 0) return;
    setNote("");
    setJustSaved(true);
  }

  return (
    <form
      className="flex flex-col gap-2 rounded-md bg-ivory p-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        handleAddNote();
      }}
    >
      <label htmlFor="deal-note-input" className="sr-only">
        Internal operations note
      </label>
      <textarea
        id="deal-note-input"
        name="note"
        rows={2}
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setJustSaved(false);
        }}
        placeholder="Add an internal operations note..."
        className="w-full resize-none rounded-sm bg-white p-2.5 font-body text-small text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      />
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-1.5 font-body text-caption text-slate select-none">
          <input
            type="checkbox"
            name="notifyAdvisor"
            checked={notifyAdvisor}
            onChange={(event) => setNotifyAdvisor(event.target.checked)}
            className="size-4 rounded border-stone accent-ink"
          />
          <span>Notify advisor via WhatsApp</span>
        </label>
        <button
          type="submit"
          disabled={note.trim().length === 0}
          className="flex h-8 items-center rounded-sm bg-ink px-3 font-body text-caption font-semibold text-white transition-colors hover:bg-graphite disabled:cursor-not-allowed disabled:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {justSaved ? "Saved!" : "Add Note"}
        </button>
      </div>
    </form>
  );
}
