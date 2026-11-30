"use client";

import { useCallback, useEffect, useState } from "react";

// TODO(saved-vehicles): localStorage persistence is a client-side interim layer.
// Replace with server actions + account-synced saved vehicles queries
// (src/features/vehicles/actions.ts and queries.ts) once the backend contract lands.

const STORAGE_KEY = "khans_saved_vehicle_ids";
const CHANGE_EVENT = "khans:saved-vehicles-change";
const MAX_SAVED_VEHICLES = 50;
const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

function isValidVehicleId(value: unknown): value is string {
  return typeof value === "string" && SLUG_PATTERN.test(value);
}

function readSavedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: string[] = [];
    for (const item of parsed) {
      if (isValidVehicleId(item) && !unique.includes(item)) {
        unique.push(item);
        if (unique.length >= MAX_SAVED_VEHICLES) break;
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function writeSavedIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-browsing write errors.
  }
}

export function useSavedVehicles() {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedIds(readSavedIds());

    const handleSync = () => {
      setSavedIds(readSavedIds());
    };

    window.addEventListener(CHANGE_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const isSaved = useCallback(
    (vehicleId: string) => savedIds.includes(vehicleId),
    [savedIds],
  );

  const toggleSaved = useCallback((vehicleId: string) => {
    // TODO(saved-vehicles): invoke toggleSavedVehicle server action when backend persistence lands.
    if (!isValidVehicleId(vehicleId)) return;
    const current = readSavedIds();
    const exists = current.includes(vehicleId);
    if (!exists && current.length >= MAX_SAVED_VEHICLES) return;
    const next = exists
      ? current.filter((id) => id !== vehicleId)
      : [...current, vehicleId];
    writeSavedIds(next);
    setSavedIds(next);
  }, []);

  const clearSaved = useCallback(() => {
    // TODO(saved-vehicles): invoke clearSavedVehicles server action when backend persistence lands.
    writeSavedIds([]);
    setSavedIds([]);
  }, []);

  return {
    savedIds,
    savedCount: savedIds.length,
    isSaved,
    toggleSaved,
    clearSaved,
  };
}
