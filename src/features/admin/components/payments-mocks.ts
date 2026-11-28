import type { StatusTone } from "@/features/admin/mocks";

// MOCK: Admin Payments & Receipts sample data — clearly labelled placeholder
// content per DESIGN.md Section 0.7 and AGENTS.md Section 2.4, mirroring the
// approved Stitch export (docs/design/admin-payments.json). Replace with the
// payments queries when the backend contract lands (docs/TASKS.md). No real
// customer, staff or business data lives here — the values are the design's
// SAMPLE content.

export type PaymentMethodIcon = "landmark" | "smartphone" | "wallet";

export type PaymentRow = {
  receipt: string;
  dateTime: string;
  customer: {
    name: string;
    tag?: "VIP" | "Corporate";
    contact: string;
  };
  vehicle: string;
  dealId: string;
  dealRef: string;
  method: {
    icon: PaymentMethodIcon;
    label: string;
    reference: string;
  };
  amount: string;
  amountNote: string;
  amountNoteTone: "slate" | "warning";
  status: {
    label: string;
    tone: StatusTone;
  };
  /** Present on unmatched rows: the manual matching action label. */
  pendingAction?: "Match" | "Verify";
};

export const paymentMethodOptions = [
  "All Payment Methods",
  "Bank Wire (RTGS / Swift)",
  "Bank Asset Finance (LPO)",
  "M-Pesa Business Till",
  "Showroom Vault Cash",
  "Direct Cheque",
] as const;

export const paymentStatusOptions = [
  "All Statuses",
  "Confirmed",
  "Pending Verification",
  "Under Review",
  "Reversed / Refunded",
] as const;

export const paymentPageSizeOptions = ["25", "50", "100"] as const;

export const paymentRows: PaymentRow[] = [
  {
    receipt: "#RCT-2024-0419",
    dateTime: "18 Oct 2024 • 11:20 AM",
    customer: {
      name: "Dr. David Kamau Mutua",
      tag: "VIP",
      contact: "d.mutua@consultants.co.ke",
    },
    vehicle: "2021 Land Rover Defender 110 D300 HSE",
    dealId: "DL-2024-8842",
    dealRef: "Deal #DL-2024-8842",
    method: {
      icon: "landmark",
      label: "Stanbic Bank (RTGS)",
      reference: "Ref: #STB-9981203",
    },
    amount: "KSh 2,000,000",
    amountNote: "Balance: KSh 12,800,000",
    amountNoteTone: "slate",
    status: { label: "Confirmed", tone: "success" },
  },
  {
    receipt: "#RCT-2024-0418",
    dateTime: "17 Oct 2024 • 04:45 PM",
    customer: {
      name: "Sarah Chebet Korir",
      contact: "+254 722 458 912",
    },
    vehicle: "2020 Mercedes-Benz GLE 400d AMG",
    dealId: "DL-2024-8839",
    dealRef: "Deal #DL-2024-8839",
    method: {
      icon: "landmark",
      label: "Asset Finance (NCBA Disbursal)",
      reference: "LPO Ref: #NCBA-AF-8902",
    },
    amount: "KSh 8,500,000",
    amountNote: "Full Settlement",
    amountNoteTone: "slate",
    status: { label: "Confirmed", tone: "success" },
  },
  {
    receipt: "#RCT-2024-0417",
    dateTime: "17 Oct 2024 • 02:15 PM",
    customer: {
      name: "Hassan Omar Noor",
      contact: "hassan.noor@frontier.ke",
    },
    vehicle: "2019 Toyota Land Cruiser Prado TZ-G",
    dealId: "DL-2024-8835",
    dealRef: "Deal #DL-2024-8835",
    method: {
      icon: "landmark",
      label: "Bank Wire (Standard Chartered)",
      reference: "Slip #SCB-5541092",
    },
    amount: "KSh 1,500,000",
    amountNote: "Inter-bank clearing",
    amountNoteTone: "warning",
    status: { label: "Pending Match", tone: "warning" },
    pendingAction: "Match",
  },
  {
    receipt: "#RCT-2024-0416",
    dateTime: "16 Oct 2024 • 01:10 PM",
    customer: {
      name: "Apex Logistics Kenya Ltd",
      tag: "Corporate",
      contact: "accounts@apexlogistics.co.ke",
    },
    vehicle: "2022 Toyota Hilux Double Cab 2.8 GD-6",
    dealId: "DL-2024-8830",
    dealRef: "Deal #DL-2024-8830",
    method: {
      icon: "landmark",
      label: "Corporate Cheque / RTGS",
      reference: "I&M Ref: #IM-1092834",
    },
    amount: "KSh 6,200,000",
    amountNote: "Full Settlement",
    amountNoteTone: "slate",
    status: { label: "Confirmed", tone: "success" },
  },
  {
    receipt: "#RCT-2024-0415",
    dateTime: "15 Oct 2024 • 05:30 PM",
    customer: {
      name: "Grace Wanjiku Mwangi",
      contact: "gw.mwangi@health.go.ke",
    },
    vehicle: "2021 Porsche Cayenne E-Hybrid",
    dealId: "DL-2024-8828",
    dealRef: "Deal #DL-2024-8828",
    method: {
      icon: "wallet",
      label: "Showroom Vault Cash",
      reference: "Received by Alex Kariuki",
    },
    amount: "KSh 500,000",
    amountNote: "Holding Deposit",
    amountNoteTone: "slate",
    status: { label: "Confirmed", tone: "success" },
  },
  {
    receipt: "#RCT-2024-0414",
    dateTime: "14 Oct 2024 • 09:12 AM",
    customer: {
      name: "Dr. David Kamau Mutua",
      tag: "VIP",
      contact: "d.mutua@consultants.co.ke",
    },
    vehicle: "2021 Land Rover Defender 110 D300 HSE",
    dealId: "DL-2024-8842",
    dealRef: "Deal #DL-2024-8842",
    method: {
      icon: "landmark",
      label: "Direct Transfer (Stanbic)",
      reference: "Ref: #STB-9972301",
    },
    amount: "KSh 500,000",
    amountNote: "Initial Reservation",
    amountNoteTone: "slate",
    status: { label: "Confirmed", tone: "success" },
  },
  {
    receipt: "#RCT-2024-0413",
    dateTime: "12 Oct 2024 • 08:35 PM",
    customer: {
      name: "Brian Kiprop Koech",
      contact: "+254 711 908 341",
    },
    vehicle: "2019 Range Rover Sport HSE",
    dealId: "DL-2024-8824",
    dealRef: "Deal #DL-2024-8824",
    method: {
      icon: "smartphone",
      label: "M-Pesa Business Till",
      reference: "Ref: #QKH8291A",
    },
    amount: "KSh 100,000",
    amountNote: "Viewing Reservation",
    amountNoteTone: "slate",
    status: { label: "Pending Match", tone: "warning" },
    pendingAction: "Verify",
  },
];
