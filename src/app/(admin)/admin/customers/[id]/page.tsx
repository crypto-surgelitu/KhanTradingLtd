import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Inbox } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { CustomerDealCard } from "@/features/admin/components/customer-deal-card";
import type { CustomerDealCardData } from "@/features/admin/components/customer-deal-card";
import { CustomerPreferences } from "@/features/admin/components/customer-preferences";
import type { CustomerPreferencesData } from "@/features/admin/components/customer-preferences";
import { CustomerProfileHeader } from "@/features/admin/components/customer-profile-header";
import type { CustomerProfileHeaderData } from "@/features/admin/components/customer-profile-header";
import { CustomerTabs } from "@/features/admin/components/customer-tabs";
import type { CustomerTab } from "@/features/admin/components/customer-tabs";
import { CustomerTimeline } from "@/features/admin/components/customer-timeline";
import { EditCustomerForm } from "@/features/customers/components/edit-customer-form";
import { getCustomerById } from "@/features/customers/queries";
import type { CustomerDetail } from "@/features/customers/queries";
import { formatDate } from "@/lib/format";
import { requireStaff } from '../../_auth';

export const metadata: Metadata = {
  title: "Customer Detail",
  description: "Customer profile and interaction history for KHANS TRADING Ltd staff.",
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen J — Customer detail. Server Component
// with the shared admin shell; interactive leaves are CustomerTabs (tab
// switching) and CustomerActions (actions menu). Record data comes from the
// live DB via getCustomerById (staff-checked, src/features/customers/queries.ts,
// Kenya DPA handling). Fields the schema cannot hold render the honest '—'
// the backend uses; lists with no table yet (activity timeline) render the
// simple "No data yet." state (docs/TASKS.md). The profile header's "Edit"
// links ?edit=customer, which renders the EditCustomerForm panel (Phase B2 —
// wired to updateCustomer).

// DESIGN.md Section 7.1 pipeline stage labels in pipeline order — the
// customer deal contract returns the raw DealStage enum, so the display
// label and step number are derived here (presentation only).
const DEAL_STAGES: readonly string[] = [
  "Enquiry Received",
  "Vehicle Reserved",
  "Documents Submitted",
  "Payment / Financing",
  "Ownership & Insurance",
  "Final Inspection",
  "Completed",
];

const DEAL_STAGE_KEYS: readonly string[] = [
  "ENQUIRY_RECEIVED",
  "VEHICLE_RESERVED",
  "DOCUMENTS_SUBMITTED",
  "PAYMENT_FINANCING",
  "OWNERSHIP_INSURANCE",
  "FINAL_INSPECTION",
  "COMPLETED",
];

function stageLabel(stage: string): string {
  const index = Math.max(0, DEAL_STAGE_KEYS.indexOf(stage));
  return `Stage ${index + 1} of ${DEAL_STAGES.length}: ${DEAL_STAGES[index]}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function buildProfile(customer: CustomerDetail): CustomerProfileHeaderData {
  const activeDeals = customer.deals.filter((deal) => deal.stage !== "COMPLETED");
  const sinceYear = new Date(customer.createdAt).getFullYear();

  return {
    statusChip: customer.kraPin
      ? "Active Profile (KRA PIN on file)"
      : "Active Profile",
    lastEngagement: `Client since ${formatDate(customer.createdAt)}`,
    initials: initials(customer.name),
    name: customer.name,
    tier: customer.vip ? "VIP Client" : "Client",
    secondaryTag: customer.tags[0] ?? "—",
    customerId: customer.id,
    phone: customer.phone,
    email: customer.email || "—",
    location: "—",
    kraPin: customer.kraPin || "—",
    kraOnFile: Boolean(customer.kraPin),
    stats: [
      {
        label: "Lifetime Purchases",
        value: `${customer.dealCount} ${customer.dealCount === 1 ? "Deal" : "Deals"}`,
        note: `${customer.lifetimeValue} total value`,
      },
      {
        label: "Active Deal",
        value: `${activeDeals.length} Active`,
        note: activeDeals[0]
          ? `${activeDeals[0].vehicle} · ${activeDeals[0].agreedPrice}`
          : "No active deal",
      },
      {
        label: "Relationship Age",
        value: `Client Since ${sinceYear}`,
        note: `Source: ${customer.source}`,
      },
      { label: "Assigned Executive", value: "—", note: "No records" },
    ],
  };
}

function buildTabs(customer: CustomerDetail): CustomerTab[] {
  const active = customer.deals.filter((deal) => deal.stage !== "COMPLETED").length;

  return [
    { id: "overview", label: "Overview", caption: "" },
    {
      id: "deals",
      label: "Deals",
      caption: customer.deals.length
        ? `${active} active, ${customer.deals.length - active} completed`
        : "No records",
    },
    { id: "payments", label: "Payments", caption: "" },
    { id: "enquiries", label: "Enquiries & Viewings", caption: "" },
    { id: "documents", label: "Documents on File", caption: "" },
    { id: "notes", label: "Notes", caption: "" },
  ];
}

function buildDealCard(customer: CustomerDetail): CustomerDealCardData | null {
  const deal = customer.deals[0];
  if (!deal) return null;

  return {
    eyebrow: `${deal.stage === "COMPLETED" ? "Completed Deal" : "Active Deal"} · #${deal.reference}`,
    chip: "—",
    title: deal.vehicle,
    specs: "—",
    stage: stageLabel(deal.stage),
    deposit: "—",
    settlement: "—",
    concierge: "—",
    price: deal.agreedPrice,
    dealId: deal.id,
    image: "",
    imageAlt: deal.vehicle,
  };
}

function buildPreferences(customer: CustomerDetail): CustomerPreferencesData {
  const prefs = customer.notificationPrefs;

  return {
    channels: [
      { id: "pref-whatsapp", label: "WhatsApp Updates", icon: "chat", defaultChecked: prefs.includes("WHATSAPP") },
      { id: "pref-sms", label: "SMS Alerts", icon: "sms", defaultChecked: prefs.includes("SMS") },
      { id: "pref-email", label: "Email Summaries", icon: "email", defaultChecked: prefs.includes("EMAIL") },
      // No marketing channel exists in the notificationPrefs contract; with
      // opt-in consent, no record means off.
      { id: "pref-marketing", label: "Marketing & New Stock", icon: "campaign", defaultChecked: prefs.includes("MARKETING") },
    ],
    interests: [
      { label: "Preferred Makes:", value: "—" },
      { label: "Preferred Body Types:", value: "—" },
      { label: "Budget Sweet Spot:", value: "—" },
      { label: "Transmission:", value: "—" },
      { label: "Sourcing Preference:", value: "—" },
    ],
    executive: { initials: "—", name: "—", role: "Not assigned" },
    consentDate: "—",
  };
}

export default async function AdminCustomerDetailPage({
  params,
  searchParams,
}: Readonly<{
  params: { id: string };
  searchParams: { [key: string]: string | string[] | undefined };
}>) {
  await requireStaff();

  const customer = await getCustomerById(params.id);
  if (!customer) notFound();

  const showEditForm = searchParams.edit === "customer";

  const profile = buildProfile(customer);
  const tabs = buildTabs(customer);
  const dealCard = buildDealCard(customer);
  const preferences = buildPreferences(customer);

  return (
    <AdminShell current="/admin/customers" topBarTitle="Customer Profile">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pb-4 font-body text-small text-slate">
        <Link href="/admin/dashboard" className="transition-colors hover:text-ink">
          Admin
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="text-ink">Sales</span>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <Link href="/admin/customers" className="transition-colors hover:text-ink">
          Customers
        </Link>
        <ChevronRight aria-hidden="true" className="size-4 text-mist" strokeWidth={1.5} />
        <span className="font-medium text-ink">
          {customer.name} ({customer.id})
        </span>
      </nav>

      <Link
        href="/admin/customers"
        className="mb-6 inline-flex min-h-11 items-center gap-2 font-body text-small font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
      >
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
        Back to Customers
      </Link>

      <CustomerProfileHeader profile={profile} />

      {showEditForm ? <EditCustomerForm customer={customer} /> : null}

      <CustomerTabs
        tabs={tabs}
        overview={
          <>
            {dealCard ? (
              <CustomerDealCard deal={dealCard} />
            ) : (
              <section aria-label="In-flight transaction" className="pb-12">
                <div className="flex flex-col items-center gap-4 rounded-md border border-stone bg-white px-6 py-16 text-center">
                  <Inbox aria-hidden="true" className="size-10 text-mist" strokeWidth={1.5} />
                  <p className="font-body text-body-l text-slate">No data yet.</p>
                </div>
              </section>
            )}
            <CustomerTimeline
              profileId={customer.id}
              composerName={customer.name}
              entries={[]}
            />
            <CustomerPreferences {...preferences} />
          </>
        }
      />
    </AdminShell>
  );
}
