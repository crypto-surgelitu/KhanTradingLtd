import { BellRing, CreditCard, Gauge, Lock, Network, RefreshCw, Shield, Store, UserCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { siteConfig } from "@/config/site";

// MOCK: Admin Settings hub sample content — clearly labelled placeholder data
// per DESIGN.md Section 0.7 and AGENTS.md Section 2.4, mirroring the approved
// Stitch export (docs/design/admin-settings-main.json). Figures, staff
// initials and service labels are the design's SAMPLE content; every business
// contact value (address, phone, email, hours) comes from src/config/site.ts
// placeholders. Replace with settings queries when the backend contract lands.

export type SettingsMicro =
  | {
      kind: "rows";
      rows: Array<{ label: string; value: string; tone?: "ink" | "success" }>;
    }
  | {
      kind: "avatars";
      avatars: Array<{ initials: string; tone: "champagne" | "ink" | "slate" | "muted"; title?: string }>;
      status: string;
    }
  | { kind: "channels"; channels: Array<{ label: string; value: string }> }
  | { kind: "indicators"; ok: string; warn: string; muted: string };

export type SettingsHubCard = {
  id: "payments" | "team" | "notifications" | "security" | "integrations" | "showrooms";
  href: string;
  icon: LucideIcon;
  badge: string;
  title: string;
  description: string;
  tags: string[];
  micro: SettingsMicro;
  footerNote: string;
  cta: string;
};

export const settingsHubCards: SettingsHubCard[] = [
  {
    id: "payments",
    href: "/staff/settings/payments",
    icon: CreditCard,
    badge: "3 Accounts Active",
    title: "Payments & Financial Routing",
    description:
      "Manage settlement accounts shown to clients, currency thresholds (KSh), RTGS clearing windows, and automated M-Pesa gateway reconciliations.",
    tags: ["Bank Accounts", "eTIMS VAT Rules", "Currency Formats", "Reconciliation Webhooks"],
    micro: {
      kind: "rows",
      rows: [
        { label: "Default Account", value: "Stanbic Bank Corporate (KES)" },
        { label: "eTIMS Middleware", value: "Syncing automatically", tone: "success" },
      ],
    },
    footerNote: "Last edited 2d ago by AK",
    cta: "Configure Payments",
  },
  {
    id: "team",
    // TODO: sub-screen not yet built
    href: "/staff/settings/team",
    icon: UserCheck,
    badge: "14 Staff Members",
    title: "Team & Role Permissions",
    description:
      "Define role boundaries across Dealership Owner, Operations Manager, Sales Executives, Inspection Leads, and Accounts desk.",
    tags: ["4 Active Roles", "Audit Log", "User Invitations", "Granular Access Control"],
    micro: {
      kind: "avatars",
      avatars: [
        { initials: "AK", tone: "champagne", title: "Alex Kariuki (Operations Manager)" },
        { initials: "TK", tone: "ink", title: "Tariq Khan (Director / Owner)" },
        { initials: "GM", tone: "slate", title: "Grace Mwangi (Head of Accounts)" },
        { initials: "+11", tone: "muted" },
      ],
      status: "8 Online now",
    },
    footerNote: "1 pending invite",
    cta: "Manage Team Access",
  },
  {
    id: "notifications",
    // TODO: sub-screen not yet built
    href: "/staff/settings/notifications",
    icon: BellRing,
    badge: "SMS & WhatsApp Live",
    title: "Notification Pipelines",
    description:
      "Automate deal progress alerts, booking reminders, and payment receipts via Safaricom SMS Gateway, WhatsApp Cloud API, and transactional SMTP.",
    tags: ["Client WhatsApp Alerts", "24h Viewing Reminders", "Stage Change Triggers", "Email Templates"],
    micro: {
      kind: "channels",
      channels: [
        { label: "WhatsApp", value: "Active" },
        { label: "SMS API", value: "Ready" },
        { label: "SMTP", value: "TLS OK" },
      ],
    },
    footerNote: "Daily cap: 5,000 msgs",
    cta: "Configure Alerts",
  },
  {
    id: "security",
    // TODO: sub-screen not yet built
    href: "/staff/settings/security",
    icon: Shield,
    badge: "KRA Compliant",
    title: "Security & Legal Compliance",
    description:
      "Manage multi-factor authentication (2FA), session timeouts, Kenya Data Protection Act (ODPC) privacy logs, and cryptographic signing keys.",
    tags: ["Two-Factor Auth (Enforced)", "Session Idle Limits", "ODPC Privacy Vault", "Audit Log Export"],
    micro: {
      kind: "rows",
      rows: [
        { label: "2FA Enforcement", value: "100% of staff enrolled" },
        { label: "ODPC Data Retention", value: "7 Years Encrypted" },
      ],
    },
    footerNote: "Session timeout: 45 min",
    cta: "Security Controls",
  },
  {
    id: "integrations",
    // TODO: sub-screen not yet built
    href: "/staff/settings/integrations",
    icon: Network,
    badge: "5 Connected Services",
    title: "Integrations & APIs",
    description:
      "Manage direct enterprise API bridges to Stanbic Host-to-Host, NCBA Asset Finance, NTSA TIMS Logbook Registry, and Safaricom Daraja.",
    tags: ["Stanbic RTGS Direct", "NTSA TIMS Gateway", "Safaricom B2C/C2B", "Google Analytics 4"],
    micro: {
      kind: "indicators",
      ok: "4 Connected",
      warn: "1 In Sandbox (NCBA)",
      muted: "99.8% Sync",
    },
    footerNote: "Active Tokens: prod_khans_live",
    cta: "Manage API Keys",
  },
  {
    id: "showrooms",
    // TODO: sub-screen not yet built
    href: "/staff/settings/showrooms",
    icon: Store,
    badge: "Westlands HQ",
    title: "Dealership & Showrooms",
    description:
      "Physical showroom addresses, operating hours, viewing appointment bay capacities, VIP consultation suites, and public contact dossiers.",
    tags: ["Westlands Facility", "Viewing Bay Allocation", "Public Contact Numbers", "Holiday Calendar"],
    micro: {
      kind: "rows",
      rows: [
        { label: "Primary Showroom", value: siteConfig.address },
        { label: "Viewing Slots", value: "4 Concurrent Bays Available" },
      ],
    },
    footerNote: siteConfig.openingHours,
    cta: "Edit Showroom Details",
  },
];

export type SettingsQuickStat = {
  label: string;
  value: string;
  note: string;
  noteTone: "success" | "slate";
  noteIcon?: boolean;
};

export const settingsQuickStats: SettingsQuickStat[] = [
  {
    label: "Settlement Routing",
    value: "3 Currencies",
    note: "KSh, USD, GBP Configured",
    noteTone: "success",
  },
  { label: "Staff Access", value: "14 Active Users", note: "4 Permission Tiers", noteTone: "slate" },
  {
    label: "Outbound Alerts",
    value: "99.4% Delivery",
    note: "Safaricom & WhatsApp Cloud",
    noteTone: "slate",
  },
  {
    label: "Compliance Status",
    value: "KRA & ODPC",
    note: "Audit Trail Enabled",
    noteTone: "success",
    noteIcon: true,
  },
];

export type SettingsFacility = {
  name: string;
  statusLabel: string;
  statusTone: "success" | "info";
  address: string;
  rows: Array<{ label: string; value: string }>;
  footer: string;
};

export const settingsFacilities: SettingsFacility[] = [
  {
    name: "Westlands Flagship",
    statusLabel: "Operational",
    statusTone: "success",
    address: siteConfig.address,
    rows: [
      { label: "Capacity:", value: "28 Luxury Vehicles on Display" },
      { label: "Client Bays:", value: "4 Private Handover Suites" },
      { label: "Phone:", value: siteConfig.phone },
    ],
    footer: "eTIMS Point of Sale: POS-01",
  },
  {
    name: "Mombasa Port Transit Bond",
    statusLabel: "Bonded Yard",
    statusTone: "info",
    address: siteConfig.address,
    rows: [
      { label: "Capacity:", value: "45 Inbound Shipments" },
      { label: "Customs Status:", value: "KRA Transit Bonded (B-782)" },
      { label: "Contact:", value: siteConfig.email },
    ],
    footer: "KRA Clearance Agent: Active",
  },
];

export type SettingsTelemetryMetric = {
  icon: LucideIcon;
  label: string;
  value: string;
  valueStyle: "number" | "text";
  note: string;
  bar?: boolean;
  check?: boolean;
};

export const settingsTelemetryMetrics: SettingsTelemetryMetric[] = [
  {
    icon: Gauge,
    label: "Server Response Latency",
    value: "42 ms",
    valueStyle: "number",
    note: "Nairobi Equinix Edge",
    bar: true,
  },
  {
    icon: Lock,
    label: "Encrypted Database Snapshot",
    value: "Today at 03:00 EAT",
    valueStyle: "text",
    note: "AES-256 GCM • Offsite S3 Cold Storage",
    check: true,
  },
  {
    icon: RefreshCw,
    label: "eTIMS v2 Transmission",
    value: "99.98%",
    valueStyle: "number",
    note: "Zero packet loss",
  },
  {
    icon: Network,
    label: "Stanbic Direct RTGS Bridge",
    value: "Host-to-Host Connected",
    valueStyle: "text",
    note: "Certificate valid until Nov 2026",
  },
];
