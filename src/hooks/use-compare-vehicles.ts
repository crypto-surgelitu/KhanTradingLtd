"use client";

import { useCallback, useEffect, useState } from "react";

// Compare selection (DESIGN.md Section 6, Screen 8) — frontend-only per the
// Phase C1 contract: there is no Compare table and none is invented, so the
// selection lives in localStorage (docs/TASKS.md). Vehicle ids are the listing
// slugs the cards carry. Cap: 3 per DESIGN.md Section 6 ("up to 3 vehicles
// side by side") — the owner's Phase E ruling over the Phase C2 spec's 4
// (docs/DECISIONS.md, resolved).

const STORAGE_KEY = "khans_compare_vehicle_ids";
const CHANGE_EVENT = "khans:compare-vehicles-change";
export const MAX_COMPARE_VEHICLES = 3;
const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

function isValidVehicleId(value: unknown): value is string {
  return typeof value === "string" && SLUG_PATTERN.test(value);
}

function readCompareIds(): string[] {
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
        if (unique.length >= MAX_COMPARE_VEHICLES) break;
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function writeCompareIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-browsing write errors.
  }
}

export function useCompareVehicles() {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    setCompareIds(readCompareIds());

    const handleSync = () => {
      setCompareIds(readCompareIds());
    };

    window.addEventListener(CHANGE_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const isCompared = useCallback(
    (vehicleId: string) => compareIds.includes(vehicleId),
    [compareIds],
  );

  // Returns false when the cap is already reached so the caller can toast.
  const toggleCompare = useCallback((vehicleId: string): boolean => {
    if (!isValidVehicleId(vehicleId)) return false;
    const current = readCompareIds();
    const exists = current.includes(vehicleId);
    if (!exists && current.length >= MAX_COMPARE_VEHICLES) return false;
    const next = exists
      ? current.filter((id) => id !== vehicleId)
      : [...current, vehicleId];
    writeCompareIds(next);
    setCompareIds(next);
    return true;
  }, []);

  const removeCompare = useCallback((vehicleId: string) => {
    const next = readCompareIds().filter((id) => id !== vehicleId);
    writeCompareIds(next);
    setCompareIds(next);
  }, []);

  const clearCompare = useCallback(() => {
    writeCompareIds([]);
    setCompareIds([]);
  }, []);

  return {
    compareIds,
    compareCount: compareIds.length,
    isCompared,
    toggleCompare,
    removeCompare,
    clearCompare,
  };
}
