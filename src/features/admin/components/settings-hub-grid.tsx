import { SettingsCategoryCard } from "@/features/admin/components/settings-category-card";
import { settingsHubCards } from "@/features/admin/components/settings-hub-mocks";

// DESIGN.md Section 8, Admin Screen F settings hub grid
// (docs/design/admin-settings-main.json): the 3x2 editorial card grid. The
// Payments card routes to the built sub-screen; the other category routes are
// stubs until their sub-screens are generated (see the TODOs in
// settings-hub-mocks.ts).

export function SettingsHubGrid() {
  return (
    <section
      aria-label="Settings categories"
      className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {settingsHubCards.map((card) => (
        <SettingsCategoryCard key={card.id} card={card} />
      ))}
    </section>
  );
}
