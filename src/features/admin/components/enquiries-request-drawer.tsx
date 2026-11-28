import { Archive, Clock, Handshake, MessageCircle, Phone, Sparkles, X } from "lucide-react";
import { EnquiriesMatchCard } from "@/features/admin/components/enquiries-match-card";
import {
  inventoryMatches,
  vehicleRequestDetail,
} from "@/features/admin/components/enquiries-mocks";

// DESIGN.md Section 8 Admin Screen E — the sticky request detail drawer drawn
// in the approved export (docs/design/admin-enquiries.json): client profile,
// client specifications and inventory matches. Presentational SAMPLE content.

const detail = vehicleRequestDetail;

export function EnquiriesRequestDrawer() {
  return (
    <aside
      aria-label="Vehicle request details"
      className="flex w-full flex-col overflow-hidden rounded-md border border-stone bg-white shadow-md 2xl:max-w-md 2xl:shrink-0"
    >
      <div className="flex items-start justify-between border-b border-stone bg-ivory p-6">
        <div>
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-body text-eyebrow uppercase text-champagne-dark">
              {detail.eyebrow}
            </span>
            <span className="rounded-sm bg-stone px-1.5 py-0.5 font-body text-caption text-slate">
              {detail.reference}
            </span>
          </p>
          <h3 className="mt-1 font-heading text-h3 lg:text-h3-lg text-ink">{detail.title}</h3>
        </div>
        {/* TODO(KHANS TRADING Ltd / backend): drawer close behaviour lands with the drawer state contract. */}
        <button
          type="button"
          aria-label="Close request details"
          className="inline-flex size-11 items-center justify-center rounded-full text-slate transition-colors hover:bg-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex flex-col gap-6 p-6">
        <section aria-label="Customer profile" className="rounded-md border border-stone bg-ivory p-4">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-champagne font-body text-body font-bold text-ink"
            >
              {detail.customer.initials}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-body text-button text-ink">{detail.customer.name}</span>
                <span className="rounded-sm bg-ink px-1.5 py-0.5 font-body text-caption font-semibold uppercase tracking-wider text-champagne">
                  {detail.customer.badge}
                </span>
              </p>
              <p className="font-body text-caption text-slate">{detail.customer.role}</p>
            </div>
          </div>
          <dl className="mb-4 mt-3 space-y-1 border-b border-stone/60 pb-4 font-body text-caption">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-mist">Phone:</dt>
              <dd className="font-medium text-ink">{detail.customer.phone}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-mist">Email:</dt>
              <dd className="font-medium text-ink">{detail.customer.email}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-mist">Previous Purchases:</dt>
              <dd className="font-medium text-ink">{detail.customer.previousPurchases}</dd>
            </div>
          </dl>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href={`tel:${detail.customer.phone.replace(/\s/g, "")}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-stone bg-white font-body text-caption text-ink transition-colors hover:bg-champagne-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Phone aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {detail.actions.call}
            </a>
            <a
              href={`https://wa.me/${detail.customer.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-success/30 bg-success/10 font-body text-caption text-success transition-colors hover:bg-success/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {detail.actions.whatsapp}
            </a>
          </div>
        </section>

        <section aria-label="Client specifications" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-body text-eyebrow uppercase text-slate">Client Specifications</h4>
            <span className="inline-flex items-center gap-1 font-body text-caption font-medium text-champagne-dark">
              <Clock aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {detail.timeline}
            </span>
          </div>
          <div className="space-y-2 rounded-md border border-stone bg-ivory p-4 font-body text-caption">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-mist">Target Trim:</span>
                <span className="font-medium text-ink">{detail.specs.trim}</span>
              </div>
              <div>
                <span className="block text-mist">Model Years:</span>
                <span className="font-medium text-ink">{detail.specs.years}</span>
              </div>
            </div>
            <div className="border-t border-stone/50 pt-2">
              <span className="block text-mist">Budget Range:</span>
              <span className="block font-heading text-price tabular-nums text-ink">
                {detail.specs.budget}
              </span>
              <span className="text-mist">{detail.specs.funding}</span>
            </div>
            <div className="border-t border-stone/50 pt-2">
              <span className="block text-mist">Must-Haves &amp; Preferences:</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {detail.specs.mustHaves.map((item) => (
                  <span key={item} className="rounded-sm border border-stone bg-white px-2 py-0.5 text-ink">
                    {item}
                  </span>
                ))}
              </span>
            </div>
            <div className="-mx-4 -mb-4 rounded-md bg-champagne-tint/60 p-4">
              <span className="block font-medium text-champagne-dark">Internal Concierge Note:</span>
              <p className="mt-0.5 font-body text-caption italic text-ink">{detail.note}</p>
            </div>
          </div>
        </section>

        <section aria-label="Inventory matches" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 font-body text-eyebrow uppercase text-slate">
              <Sparkles aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
              Inventory Matches (2 Available)
            </h4>
            <span className="rounded-sm bg-success/10 px-2 py-0.5 font-body text-caption font-semibold text-success">
              Instant Allocate
            </span>
          </div>
          {inventoryMatches.map((match) => (
            <EnquiriesMatchCard key={match.id} match={match} />
          ))}
        </section>
      </div>

      {/* TODO(KHANS TRADING Ltd / backend): convert / status / archive wired with the requests actions contract. */}
      <div className="flex flex-col gap-2 border-t border-stone bg-white p-4">
        <button
          type="button"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-ink font-body text-button text-white shadow-sm transition-all hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:active:scale-98"
        >
          <Handshake aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} />
          {detail.actions.convert}
        </button>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="relative">
            <label htmlFor="request-status" className="sr-only">
              Request status
            </label>
            <select
              id="request-status"
              defaultValue={detail.actions.statusOptions[0]}
              className="h-11 w-full appearance-none rounded-sm border border-stone bg-ivory px-3 font-body text-caption text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {detail.actions.statusOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center gap-1 rounded-sm border border-stone font-body text-caption text-slate transition-colors hover:border-danger hover:bg-danger/10 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <Archive aria-hidden="true" className="size-4" strokeWidth={1.5} />
            {detail.actions.archive}
          </button>
        </div>
      </div>
    </aside>
  );
}
