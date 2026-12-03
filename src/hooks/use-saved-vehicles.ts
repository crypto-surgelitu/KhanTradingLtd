"use client";

import { useCallback, useEffect, useState } from "react";
import type { VehicleCardData } from "@/components/shared/vehicle-card";

// Saved vehicles (DESIGN.md Section 6, Screen 7) — Phase D2 pivot: the saved
// list is a frontend-only localStorage store of vehicle SUMMARY snapshots
// (not just ids). Clicking the heart writes the card data the UI needs, so
// the Saved screen renders with zero backend calls (no API route, no query).
// Same persistence pattern as use-compare-vehicles.ts. The id mirrors the
// listing slug — the only identifier the UI carries.

const STORAGE_KEY = "khan-saved-vehicles";
const CHANGE_EVENT = "khans:saved-vehicles-change";
const MAX_SAVED_VEHICLES = 50;
const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

export type SavedVehicleSummary = VehicleCardData & {
  id: string;
  title: string;
};

function isValidSummary(value: unknown): value is SavedVehicleSummary {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<SavedVehicleSummary>;
  return (
    typeof record.id === "string" &&
    SLUG_PATTERN.test(record.id) &&
    typeof record.slug === "string" &&
    typeof record.title === "string" &&
    typeof record.price === "number" &&
    typeof record.image === "string"
  );
}

function readSaved(): SavedVehicleSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: SavedVehicleSummary[] = [];
    for (const item of parsed) {
      if (isValidSummary(item) && !unique.some((entry) => entry.id === item.id)) {
        unique.push(item);
        if (unique.length >= MAX_SAVED_VEHICLES) break;
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function writeSaved(vehicles: SavedVehicleSummary[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-browsing write errors.
  }
}

export function useSavedVehicles() {
  const [savedVehicles, setSavedVehicles] = useState<SavedVehicleSummary[]>([]);

  useEffect(() => {
    setSavedVehicles(readSaved());

    const handleSync = () => {
      setSavedVehicles(readSaved());
    };

    window.addEventListener(CHANGE_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const isSaved = useCallback(
    (id: string) => savedVehicles.some((vehicle) => vehicle.id === id),
    [savedVehicles],
  );

  const toggleSavedVehicle = useCallback((vehicle: SavedVehicleSummary) => {
    const current = readSaved();
    const exists = current.some((entry) => entry.id === vehicle.id);
    const next = exists
      ? current.filter((entry) => entry.id !== vehicle.id)
      : [vehicle, ...current].slice(0, MAX_SAVED_VEHICLES);
    writeSaved(next);
    setSavedVehicles(next);
  }, []);

  const removeSavedVehicle = useCallback((id: string) => {
    const next = readSaved().filter((entry) => entry.id !== id);
    writeSaved(next);
    setSavedVehicles(next);
  }, []);

  const clearSavedVehicles = useCallback(() => {
    writeSaved([]);
    setSavedVehicles([]);
  }, []);

  return {
    savedVehicles,
    savedCount: savedVehicles.length,
    isSaved,
    toggleSavedVehicle,
    removeSavedVehicle,
    clearSavedVehicles,
  };
}
