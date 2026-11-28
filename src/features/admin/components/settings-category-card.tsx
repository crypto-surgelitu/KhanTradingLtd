import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsHubCard, SettingsMicro } from "@/features/admin/components/settings-hub-mocks";

// One category card on the Settings hub (DESIGN.md Section 8, Admin Screen F;
// docs/design/admin-settings-main.json). The whole card is clickable through a
// stretched link; the CTA row keeps the visible action label from the design.

type AvatarTone = Extract<SettingsMicro, { kind: "avatars" }>["avatars"][number]["tone"];

const avatarTones: Record<AvatarTone, string> = {
  champagne: "bg-champagne text-ink",
  ink: "bg-ink text-white",
  slate: "bg-slate text-white",
  muted: "bg-stone text-slate",
};

function CardMicro({ micro }: { micro: SettingsMicro }) {
  if (micro.kind === "rows") {
    return (
      <div className="space-y-1.5 rounded-lg border border-stone/80 bg-ivory p-3 font-body text-caption">
        {micro.rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 text-slate">
            <span className="text-mist">{row.label}</span>
            <span className={cn("text-right font-medium", row.tone === "success" ? "text-success" : "text-ink")}>
              {row.value}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (micro.kind === "avatars") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-stone/80 bg-ivory p-3">
        <div className="flex items-center -space-x-2">
          {micro.avatars.map((avatar) => (
            <span
              key={avatar.initials}
              title={avatar.title}
              className={cn(
                "flex size-7 items-center justify-center rounded-full border-2 border-white font-body text-caption font-semibold",
                avatarTones[avatar.tone],
              )}
            >
              {avatar.initials}
            </span>
          ))}
        </div>
        <span className="flex items-center gap-1 font-body text-caption text-success">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
          {micro.status}
        </span>
      </div>
    );
  }

  if (micro.kind === "channels") {
    return (
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-stone/80 bg-ivory p-3 text-center font-body text-caption">
        {micro.channels.map((channel) => (
          <div key={channel.label} className="rounded-sm border border-stone/60 bg-white p-1.5">
            <span className="block text-mist">{channel.label}</span>
            <span className="font-semibold text-success">{channel.value}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone/80 bg-ivory p-3 font-body text-caption">
      <span className="flex items-center gap-1.5 text-slate">
        <span aria-hidden="true" className="size-2 rounded-full bg-success" />
        {micro.ok}
      </span>
      <span className="flex items-center gap-1.5 text-warning">
        <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
        {micro.warn}
      </span>
      <span className="text-mist">{micro.muted}</span>
    </div>
  );
}

export function SettingsCategoryCard({ card }: { card: SettingsHubCard }) {
  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-md border border-stone bg-white shadow-sm transition-colors hover:border-ink/30 hover:shadow-md">
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-lg border border-champagne/20 bg-champagne-tint text-champagne-dark"
          >
            <card.icon className="size-6" strokeWidth={1.5} />
          </span>
          <span className="rounded-full border border-success/20 bg-success/10 px-2.5 py-1 font-body text-caption font-semibold text-success">
            {card.badge}
          </span>
        </div>

        <h3 className="mb-2 font-heading text-h3 text-ink transition-colors group-hover:text-champagne-dark">
          <Link
            href={card.href}
            className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {card.title}
          </Link>
        </h3>
        <p className="mb-6 font-body text-small leading-relaxed text-slate">{card.description}</p>

        <div className="mb-6 flex flex-wrap gap-1.5">
          {card.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-sm border border-stone bg-ivory px-2.5 py-1 font-body text-caption text-slate"
            >
              {tag}
            </span>
          ))}
        </div>

        <CardMicro micro={card.micro} />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-stone bg-ivory px-6 py-3">
        <span className="font-body text-caption text-mist">{card.footerNote}</span>
        <span className="inline-flex items-center gap-1.5 font-body text-button text-ink transition-colors group-hover:text-champagne-dark">
          {card.cta}
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </span>
      </div>
    </article>
  );
}
