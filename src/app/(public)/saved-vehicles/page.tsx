import type { Metadata } from "next";
import { SavedVehiclesClient } from "@/features/saved-vehicles/components/saved-vehicles-client";

export const metadata: Metadata = {
  title: "Saved Vehicles",
  description:
    "Review your saved shortlist, compare key specifications side-by-side, or proceed to enquiry with our automotive advisors.",
};

// DESIGN.md Section 6, Screen 7 — Saved Vehicles. Phase D2 pivot: the saved
// list lives in the visitor's browser (localStorage summaries), so the screen
// body is the client leaf below and this server component only carries the
// metadata (Next.js requires metadata exports to stay server-side).
export default function SavedVehiclesPage() {
  return <SavedVehiclesClient />;
}
