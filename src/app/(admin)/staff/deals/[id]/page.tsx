import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Car,
  Check,
  CheckCircle,
  ChevronRight,
  CircleCheck,
  FileText,
  Download,
  Eye,
  History,
  Info,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Banknote,
  Phone,
  PlusCircle,
  ReceiptText,
  Verified,
} from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { DealHeaderActions } from "@/features/admin/components/deal-header-actions";
import { DealNoteForm } from "@/features/admin/components/deal-note-form";
import { CancelDealConfirm } from "@/features/deals/components/cancel-deal-confirm";
import { MoveDealStageForm } from "@/features/deals/components/move-deal-stage-form";
import { RecordPaymentForm } from "@/features/deals/components/record-payment-form";
import { DEAL_STAGES } from "@/features/deals/schemas";
import { getDealById } from "@/features/deals/queries";
import { requireStaff } from '../../_auth';

export const metadata: Metadata = {
  title: "Deal Detail",
  description: "Deal dossier and settlement breakdown for KHANS TRADING Ltd.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen H — Deal Detail, built from
// docs/design/admin-deal-detail.json. Server Component inside the shared
// AdminShell (which provides the sidebar, top bar and <main> landmark);
// the overflow menu / action buttons and the quick-note form are the client
// leaves. Deal, customer and vehicle values come from the live DB via
// getDealById (staff-checked, src/features/deals/queries.ts); the ledger
// and timeline are honest empty arrays until the payments/updates tables
// land (docs/TASKS.md) and render simple "No data yet." states below. The
// header's "Move to Next Stage" links ?move=stage, which renders the
// MoveDealStageForm panel (Phase B2 — wired to moveDealStage), and the
// header's hold / cancel / record-payment controls render their panels or
// call putDealOnHold directly (Phase B4 — wired to the remaining deal
// actions).

const metricTone: Record<string, string> = {
  ink: "text-ink",
  success: "text-success",
  info: "text-info",
  "champagne-dark": "text-champagne-dark",
};

const noteTone: Record<string, string> = {
  mist: "text-mist",
  success: "text-success",
  slate: "text-slate",
  warning: "text-warning",
};

const statusPillTone: Record<string, string> = {
  ink: "bg-stone/60 text-ink",
  "champagne-dark": "bg-champagne-tint text-champagne-dark",
  success: "bg-success/10 text-success",
};

const amountTone: Record<string, string> = {
  ink: "text-ink",
  slate: "text-slate",
  success: "text-success",
  info: "text-info",
};

const timelineDotTone: Record<string, string> = {
  champagne: "bg-champagne",
  graphite: "bg-graphite",
  success: "bg-success",
  slate: "bg-slate",
};

export default async function AdminDealDetailPage({
  params,
  searchParams,
}: Readonly<{
  params: { id: string };
  searchParams: { [key: string]: string | string[] | undefined };
}>) {
  await requireStaff();

  const deal = await getDealById(params.id);
  if (!deal) notFound();

  // The DealDetail contract returns no raw stage enum, but its seven stage
  // steps are index-aligned with DEAL_STAGES and the current one is marked
  // active (src/features/deals/queries.ts) — derive the enum from that.
  const activeIndex = Math.max(
    0,
    deal.stages.findIndex((stage) => stage.state === "active"),
  );
  const currentStage = DEAL_STAGES[activeIndex];

  // getDealById folds the hold flag into its display status
  // ("<stage> (On hold)") — derive the boolean back out for the toggle.
  const onHold = deal.status.includes("(On hold)");

  const showMoveForm = searchParams.move === "stage";
  const showPaymentForm = searchParams.record === "payment";
  const showCancelConfirm = searchParams.cancel === "deal";

  // getDealById formats money as "KSh 14,800,000", while the metric strip
  // renders its own "KSh" label above a bare figure (the mock contract).
  // Strip the prefix so the designed composite renders unchanged.
  const metrics = deal.metrics.map((metric) => ({
    ...metric,
    amount: metric.amount.replace(/^KSh\s*/, ""),
  }));

  return (
    <AdminShell current="/staff/deals">
      <div className="flex flex-col gap-8 pb-8">
        {/* Sub-header and breadcrumbs */}
        <section aria-label="Deal header" className="flex flex-col gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-caption text-slate">
            <Link href="/staff/dashboard" className="transition-colors hover:text-ink">
              Sales
            </Link>
            <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
            <Link href="/staff/deals" className="transition-colors hover:text-ink">
              Deals Pipeline
            </Link>
            <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
            <span className="font-medium text-ink">{deal.breadcrumbTitle}</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-h2 text-ink lg:text-h2-lg">{deal.reference}</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-champagne-tint px-3 py-1 font-body text-caption font-medium text-champagne-dark">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-champagne motion-safe:animate-pulse" />
                  {deal.status}
                </span>
              </div>
              <span aria-hidden="true" className="hidden h-4 w-px bg-stone sm:block" />
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-full bg-graphite font-body text-caption font-medium text-champagne">
                  {deal.advisor.initials}
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-small font-medium leading-none text-ink">{deal.advisor.name}</span>
                  <span className="mt-1 font-body text-caption leading-none text-mist">{deal.advisor.role}</span>
                </div>
              </div>
              <span aria-hidden="true" className="hidden h-4 w-px bg-stone sm:block" />
              <span className="font-body text-caption text-slate">{deal.created}</span>
            </div>

            <DealHeaderActions dealId={params.id} onHold={onHold} />
          </div>
        </section>

        {showMoveForm ? (
          <MoveDealStageForm dealId={params.id} currentStage={currentStage} />
        ) : null}

        {showPaymentForm ? (
          <RecordPaymentForm dealId={params.id} balanceLabel={deal.ledgerTotals.remaining} />
        ) : null}

        {showCancelConfirm ? <CancelDealConfirm dealId={params.id} /> : null}

        {/* Key metrics strip and pipeline stage indicator */}
        <section aria-label="Deal summary" className="rounded-md bg-white p-6 shadow-sm">
          <dl className="grid grid-cols-1 gap-6 pb-6 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className={
                  metric.label === "Outstanding Balance"
                    ? "flex flex-col rounded-md bg-ivory p-4"
                    : "flex flex-col"
                }
              >
                <dt className="mb-1 font-body text-eyebrow uppercase text-slate">{metric.label}</dt>
                <dd className="flex flex-col">
                  <span className="flex items-baseline gap-1">
                    <span className="font-body text-caption text-mist">KSh</span>
                    <span className={`font-heading text-display tracking-tight ${metricTone[metric.tone]}`}>
                      {metric.amount}
                    </span>
                  </span>
                  <span className={`mt-1 flex items-center gap-1 font-body text-caption ${noteTone[metric.noteTone]}`}>
                    {metric.noteTone === "success" ? (
                      <Verified aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    ) : metric.noteTone === "warning" ? (
                      <Info aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    ) : null}
                    {metric.note}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="relative overflow-x-auto border-t border-stone pb-2 pt-6">
            <span aria-hidden="true" className="absolute left-6 right-6 top-10 h-1 bg-stone/60" />
            <span aria-hidden="true" className="absolute left-6 top-10 h-1 w-1/2 bg-champagne" />
            <ol aria-label="Deal pipeline stages" className="relative flex w-max items-start justify-between gap-6">
            {deal.stages.map((stage) => (
              <li key={stage.n} className="flex w-28 flex-col items-center">
                {stage.state === "done" ? (
                  <span className="flex size-8 items-center justify-center rounded-full bg-graphite text-white shadow-sm">
                    <Check aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  </span>
                ) : stage.state === "active" ? (
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink text-champagne shadow-md ring-4 ring-champagne-tint">
                    <Banknote aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  </span>
                ) : (
                  <span className="flex size-8 items-center justify-center rounded-full bg-stone/60 font-body text-caption font-medium text-mist">
                    {stage.n}
                  </span>
                )}
                <span
                  className={
                    stage.state === "active"
                      ? "mt-2 text-center font-body text-small font-semibold text-champagne-dark"
                      : stage.state === "done"
                        ? "mt-2 text-center font-body text-small font-medium text-ink"
                        : "mt-2 text-center font-body text-small font-medium text-mist"
                  }
                >
                  {stage.label}
                </span>
                {stage.state === "active" ? (
                  <span className="mt-0.5 rounded-sm bg-champagne-tint px-2 py-0.5 font-body text-caption font-medium text-champagne-dark">
                    {stage.note}
                  </span>
                ) : (
                  <span className="mt-0.5 font-body text-caption text-mist">{stage.note}</span>
                )}
              </li>
            ))}
            </ol>
          </div>
        </section>

        {/* Customer dossier and contracted vehicle */}
        <section aria-label="Deal parties" className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Customer dossier */}
          <article className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
                <div className="flex items-center gap-2">
                  <BadgeCheck aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
                  <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">Customer Dossier</h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-champagne-tint px-2.5 py-1 font-body text-caption font-medium text-champagne-dark">
                  <Verified aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  {deal.customer.badge}
                </span>
              </div>

              <div className="flex items-start gap-4 pb-6">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink font-heading text-h3 text-white">
                  {deal.customer.initials}
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-heading text-h3 text-ink">{deal.customer.name}</span>
                  <span className="font-body text-small text-slate">{deal.customer.role}</span>
                  <span className="mt-1 flex items-center gap-1 font-body text-caption text-mist">
                    <MapPin aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    {deal.customer.location}
                  </span>
                </div>
              </div>

              <dl className="mb-6 grid grid-cols-2 gap-4 rounded-md bg-ivory p-4">
                <div className="flex flex-col">
                  <dt className="font-body text-caption uppercase text-mist">KRA PIN</dt>
                  <dd className="flex flex-col">
                    <span className="flex items-center gap-1.5">
                      <span className="font-body text-body font-medium text-ink">{deal.customer.kraPin}</span>
                      <Verified aria-hidden="true" className="size-4 text-success" strokeWidth={1.5} />
                    </span>
                    <span className="font-body text-caption text-success">{deal.customer.kraNote}</span>
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="font-body text-caption uppercase text-mist">National ID / Passport</dt>
                  <dd className="flex flex-col">
                    <span className="flex items-center gap-1.5">
                      <span className="font-body text-body font-medium text-ink">{deal.customer.idNumber}</span>
                      <CircleCheck aria-hidden="true" className="size-4 text-success" strokeWidth={1.5} />
                    </span>
                    <span className="font-body text-caption text-slate">{deal.customer.idNote}</span>
                  </dd>
                </div>
              </dl>

              <dl className="flex flex-col gap-2 font-body text-small">
                <div className="flex items-center justify-between py-1.5">
                  <dt className="flex items-center gap-2 text-mist">
                    <Phone aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    Direct Phone
                  </dt>
                  <dd className="font-medium text-ink">{deal.customer.phone}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="flex items-center gap-2 text-mist">
                    <Mail aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    Official Email
                  </dt>
                  <dd>
                    <a
                      href={`mailto:${deal.customer.email}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-ink transition-colors hover:text-champagne-dark"
                    >
                      {deal.customer.email}
                    </a>
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="flex items-center gap-2 text-mist">
                    <History aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    Previous Acquisition
                  </dt>
                  <dd className="font-medium text-ink">{deal.customer.previous}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone pt-6">
              <a
                href={deal.customer.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 rounded-md bg-champagne-tint px-4 font-body text-button text-champagne-dark transition-colors hover:bg-champagne hover:text-ink"
              >
                <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.5} />
                WhatsApp
              </a>
              <a
                href={deal.customer.phoneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 rounded-md bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone"
              >
                <Phone aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Call Client
              </a>
              <Link
                href={deal.customer.profileHref}
                className="ml-auto flex min-h-11 items-center gap-1 font-body text-button text-slate transition-colors hover:text-ink"
              >
                Full Profile
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
              </Link>
            </div>
          </article>

          {/* Contracted vehicle */}
          <article className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
                <div className="flex items-center gap-2">
                  <Car aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
                  <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">Contracted Vehicle</h2>
                </div>
                <span className="rounded-full bg-champagne-tint px-2.5 py-1 font-body text-caption font-medium text-champagne-dark">
                  {deal.vehicle.status}
                </span>
              </div>

              <div className="flex gap-4 pb-4">
                <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-md bg-stone/40">
                  {deal.vehicle.image ? (
                    <Image
                      src={deal.vehicle.image}
                      alt={deal.vehicle.imageAlt}
                      fill
                      sizes="144px"
                      className="object-cover"
                    />
                  ) : null}
                  <span className="absolute bottom-1 right-1 rounded-sm bg-ink/80 px-1.5 py-0.5 font-body text-caption text-white">
                    {deal.vehicle.stock}
                  </span>
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="font-heading text-h3 leading-tight text-ink">{deal.vehicle.title}</span>
                  <span className="mt-0.5 font-body text-caption text-slate">{deal.vehicle.edition}</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-sm bg-stone/40 px-2 py-0.5 font-body text-caption font-medium text-ink">
                      {deal.vehicle.reg}
                    </span>
                    <span className="rounded-sm bg-stone/40 px-2 py-0.5 font-body text-caption text-slate">
                      {deal.vehicle.mileage}
                    </span>
                    <span className="rounded-sm bg-stone/40 px-2 py-0.5 font-body text-caption text-slate">
                      {deal.vehicle.engine}
                    </span>
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4 py-2">
                <div className="flex flex-col rounded-md bg-ivory p-3">
                  <dt className="font-body text-caption text-mist">Physical Showroom Bay</dt>
                  <dd className="mt-0.5 font-body text-small font-medium text-ink">{deal.vehicle.bay}</dd>
                </div>
                <div className="flex flex-col rounded-md bg-ivory p-3">
                  <dt className="font-body text-caption text-mist">Chassis / VIN Code</dt>
                  <dd className="mt-0.5 truncate font-body text-small font-medium text-ink">{deal.vehicle.vin}</dd>
                </div>
              </dl>

              <dl className="mb-2 flex items-center justify-between rounded-md bg-ivory p-4">
                <div className="flex flex-col">
                  <dt className="font-body text-caption text-mist">Asking List Price</dt>
                  <dd className="font-heading text-price text-slate line-through">{deal.vehicle.asking}</dd>
                </div>
                <div className="flex flex-col text-right">
                  <dt className="font-body text-caption text-mist">{deal.vehicle.discountNote}</dt>
                  <dd className="font-heading text-price text-ink">{deal.vehicle.contract}</dd>
                </div>
              </dl>

              <ul className="flex flex-wrap gap-2 pt-1">
                {deal.vehicle.compliance.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1 rounded-sm bg-stone/40 px-2 py-1 font-body text-caption text-success"
                  >
                    <CheckCircle aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone pt-6">
              <Link
                href={`/vehicles/${deal.vehicle.id}`}
                className="flex min-h-11 items-center gap-1.5 rounded-md bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone"
              >
                <Eye aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Vehicle Listing
              </Link>
              {/* TODO(KHANS TRADING Ltd / backend): generated documents download
                  wiring (features/documents). */}
              <button
                type="button"
                className="flex min-h-11 items-center gap-1.5 rounded-md bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <FileText aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Spec Sheet
              </button>
              <button
                type="button"
                className="ml-auto flex min-h-11 items-center gap-1.5 rounded-md bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Download aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Inspection Dossier
              </button>
            </div>
          </article>
        </section>

        {/* Financial ledger and activity timeline */}
        <section aria-label="Deal ledger and activity" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <article className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
                <div className="flex items-center gap-2">
                  <ReceiptText aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
                  <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">
                    Deal Ledger &amp; Settlement Breakdown
                  </h2>
                </div>
                <button
                  type="button"
                  className="flex min-h-11 items-center gap-1.5 rounded-sm bg-ivory px-3 font-body text-button text-ink transition-colors hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Download aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  PDF Statement
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-small">
                  <caption className="sr-only">Deal ledger and settlement breakdown</caption>
                  <thead>
                    <tr className="font-body text-caption uppercase text-slate">
                      <th scope="col" className="px-2 py-3 font-medium">Description / Reference</th>
                      <th scope="col" className="px-2 py-3 font-medium">Date</th>
                      <th scope="col" className="px-2 py-3 font-medium">Status</th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">Amount (KSh)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deal.ledger.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-2 py-3.5 text-center font-body text-small text-slate"
                        >
                          No data yet.
                        </td>
                      </tr>
                    ) : deal.ledger.map((row) => (
                      <tr
                        key={row.description}
                        className={
                          "highlighted" in row && row.highlighted
                            ? "bg-champagne-tint/30"
                            : "transition-colors hover:bg-ivory"
                        }
                      >
                        <td className="px-2 py-3.5">
                          <div className="font-medium text-ink">{row.description}</div>
                          <div className="font-body text-caption text-mist">{row.reference}</div>
                        </td>
                        <td className="px-2 py-3.5 font-body text-caption text-slate">{row.date}</td>
                        <td className="px-2 py-3.5">
                          <span
                            className={`inline-flex rounded-sm px-2 py-0.5 font-body text-caption font-medium ${statusPillTone[row.statusTone]}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className={`px-2 py-3.5 text-right font-medium ${amountTone[row.amountTone]}`}>
                          {row.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <dl className="mt-4 flex flex-col gap-2 rounded-md bg-ivory p-4">
                <div className="flex items-center justify-between font-body text-small text-slate">
                  <dt>Total Payments &amp; Facilities In Transit</dt>
                  <dd className="font-medium text-ink">{deal.ledgerTotals.paymentsInTransit}</dd>
                </div>
                <div className="border-t border-stone pt-2">
                  <dt className="font-heading text-h3 text-ink">Remaining Conveyance Balance</dt>
                  <dd className="flex items-center justify-between gap-4">
                    <span className="font-body text-caption text-mist">{deal.ledgerTotals.remainingNote}</span>
                    <span className="font-heading text-price text-ink">{deal.ledgerTotals.remaining}</span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone pt-6">
              <button
                type="button"
                className="flex min-h-11 items-center gap-1.5 rounded-md bg-ink px-4 font-body text-button text-white transition-colors hover:bg-graphite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <PlusCircle aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Record New Payment
              </button>
              <button
                type="button"
                className="flex min-h-11 items-center gap-1.5 rounded-md bg-ivory px-4 font-body text-button text-ink transition-colors hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Mail aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Email Statement
              </button>
              <span className="ml-auto flex items-center gap-1 font-body text-caption text-mist">
                <Lock aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {deal.ledgerTotals.auditNote}
              </span>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
                <div className="flex items-center gap-2">
                  <History aria-hidden="true" className="size-6 text-champagne" strokeWidth={1.5} />
                  <h2 className="font-heading text-h3 text-ink lg:text-h3-lg">Activity Timeline</h2>
                </div>
                <span className="font-body text-caption text-mist">{deal.timelineCount}</span>
              </div>

              {deal.timeline.length === 0 ? (
                <p className="font-body text-small text-slate">No data yet.</p>
              ) : (
              <ol className="flex flex-col">
                {deal.timeline.map((event, index) => (
                  <li key={event.title} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={`mt-1 size-3.5 rounded-full ring-4 ring-white ${timelineDotTone[event.tone]}`}
                      />
                      {index < deal.timeline.length - 1 ? (
                        <span aria-hidden="true" className="w-0.5 flex-1 bg-stone" />
                      ) : null}
                    </div>
                    <div className="flex flex-col pb-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-body text-small font-semibold text-ink">{event.title}</span>
                        <span className="shrink-0 font-body text-caption text-mist">{event.when}</span>
                      </div>
                      <p className="mt-0.5 font-body text-caption text-slate">{event.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
              )}
            </div>

            <div className="mt-4 border-t border-stone pt-4">
              <DealNoteForm />
            </div>
          </article>
        </section>
      </div>
    </AdminShell>
  );
}
