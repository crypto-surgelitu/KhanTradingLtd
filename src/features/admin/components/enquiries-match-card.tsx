import Image from "next/image";
import { ArrowLeftRight, CheckCircle2, Eye, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InventoryMatch } from "@/features/admin/components/enquiries-mocks";

// Inventory-match card drawn twice in the request detail drawer of the
// approved export (docs/design/admin-enquiries.json). Thumbnails are the
// export's real images converted to WebP (public/images/admin-enquiries/).

type EnquiriesMatchCardProps = {
  match: InventoryMatch;
};

export function EnquiriesMatchCard({ match }: EnquiriesMatchCardProps) {
  const MatchIcon = match.matchTone === "success" ? CheckCircle2 : ArrowLeftRight;

  return (
    <article
      className={cn(
        "rounded-md border bg-white p-4 shadow-sm transition-colors",
        match.featured
          ? "border-2 border-champagne/60 hover:border-champagne"
          : "border-stone hover:border-slate",
      )}
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-body text-caption font-semibold",
            match.matchTone === "success" ? "bg-success text-white" : "bg-info/10 text-info",
          )}
        >
          <MatchIcon aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
          {match.matchLabel}
        </span>
        <span
          className={cn(
            "rounded-sm px-2 py-0.5 font-body text-caption font-medium",
            match.locationTone === "success" ? "bg-success/10 text-success" : "bg-info/10 text-info",
          )}
        >
          {match.location}
        </span>
      </div>

      <div className="mb-4 flex gap-3">
        <Image
          src={match.image}
          alt={match.imageAlt}
          width={match.imageW}
          height={match.imageH}
          className="h-16 w-20 shrink-0 rounded-sm border border-stone object-cover"
        />
        <div className="min-w-0">
          <h5 className="font-body text-small font-semibold text-ink">{match.title}</h5>
          <p className="font-body text-caption text-slate">{match.meta}</p>
          <p className="mt-0.5 font-heading text-price tabular-nums text-ink">
            {match.price}{" "}
            <span className="font-body text-caption font-normal text-mist">{match.priceNote}</span>
          </p>
        </div>
      </div>

      <dl className="mb-3 space-y-0.5 rounded-sm border border-stone/50 bg-ivory p-2 font-body text-caption text-slate">
        {match.facts.map((fact) => (
          <div key={fact.label} className="flex flex-wrap justify-between gap-2">
            <dt>{fact.label}</dt>
            <dd
              className={cn(
                "font-medium",
                fact.tone === "warning" ? "text-warning" : "text-ink",
              )}
            >
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* TODO(KHANS TRADING Ltd / backend): propose / inspection-sheet actions wired with the requests actions contract. */}
      {match.actionKind === "accent" ? (
        <button
          type="button"
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm bg-champagne font-body text-small text-ink transition-colors hover:bg-champagne-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Send aria-hidden="true" className="size-4" strokeWidth={1.5} />
          {match.action}
        </button>
      ) : (
        <button
          type="button"
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm border border-stone bg-white font-body text-small text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Eye aria-hidden="true" className="size-4" strokeWidth={1.5} />
          {match.action}
        </button>
      )}
    </article>
  );
}
