import { BadgeCheck } from "lucide-react";
import { settingsQuickStats } from "@/features/admin/components/settings-hub-mocks";

// DESIGN.md Section 8, Admin Screen F quick stats bar inside the settings
// header banner (docs/design/admin-settings-main.json). Figures are the
// design's SAMPLE content.

export function SettingsQuickStats() {
  return (
    <div className="mt-8 grid grid-cols-2 gap-4 border-t border-stone/70 pt-8 md:grid-cols-4">
      {settingsQuickStats.map((stat) => (
        <div key={stat.label} className="flex flex-col">
          <span className="font-body text-caption uppercase text-mist">{stat.label}</span>
          <span className="mt-0.5 font-heading text-h3 text-ink">{stat.value}</span>
          <span
            className={`mt-0.5 flex items-center gap-1 font-body text-caption ${
              stat.noteTone === "success" ? "text-success" : "text-slate"
            }`}
          >
            {stat.noteTone === "success" && !stat.noteIcon ? (
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            ) : null}
            {stat.noteIcon ? (
              <BadgeCheck aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
            ) : null}
            {stat.note}
          </span>
        </div>
      ))}
    </div>
  );
}
