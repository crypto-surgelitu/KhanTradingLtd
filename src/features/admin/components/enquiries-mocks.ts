// MOCK: remove when backend ready — clearly-labelled SAMPLE content transcribed
// from the approved Stitch export (docs/design/admin-enquiries.json, screen
// b766866763ac43c7b3c8c90b754c2268), per DESIGN.md Section 0.7. No real
// customer, staff or business data lives here. Served from the components
// folder because src/features/*/mocks.ts is outside the frontend edit grant
// (opencode.json permissions). Swaps to features/admin/queries.ts contracts
// without UI changes (docs/TASKS.md).

import type { StatusTone } from "@/features/admin/mocks";

export type EnquiriesTone = StatusTone | "champagne";

export type EnquiriesStat = {
  label: string;
  icon: "search" | "mail" | "lock" | "trend";
  value: string;
  unit: string;
  trend?: string;
  footAlign: "inline" | "split";
  foot: { text: string; tone: EnquiriesTone }[];
};

export const enquiriesStats: EnquiriesStat[] = [
  {
    label: "Active Requests",
    icon: "search",
    value: "14",
    unit: "Open Requests",
    footAlign: "inline",
    foot: [
      { text: "8 Sourcing", tone: "info" },
      { text: "4 Found", tone: "success" },
      { text: "2 New", tone: "champagne" },
    ],
  },
  {
    label: "Direct Enquiries",
    icon: "mail",
    value: "28",
    unit: "Pending",
    footAlign: "inline",
    foot: [{ text: "94% within 2h SLA target", tone: "success" }],
  },
  {
    label: "Active Holds",
    icon: "lock",
    value: "6",
    unit: "Reserved Units",
    footAlign: "split",
    foot: [
      { text: "Total Hold Value:", tone: "muted" },
      { text: "KSh 45.2M", tone: "ink" },
    ],
  },
  {
    label: "Sourcing Conversion",
    icon: "trend",
    value: "68%",
    unit: "Quarter-to-date close rate",
    trend: "+4.2%",
    footAlign: "split",
    foot: [
      { text: "Quarter-to-date close rate", tone: "muted" },
      { text: "19 Closed", tone: "ink" },
    ],
  },
];

export type EnquiriesTab = {
  id: "enquiries" | "reservations" | "requests";
  label: string;
  count: string;
  icon?: boolean;
};

export const enquiriesTabs: EnquiriesTab[] = [
  { id: "enquiries", label: "Enquiries", count: "28" },
  { id: "reservations", label: "Reservations", count: "6" },
  { id: "requests", label: "Vehicle Requests", count: "14 Active", icon: true },
];

export const enquiriesFilterOptions = {
  status: ["Status: All (14)", "New (2)", "Sourcing (8)", "Found (4)", "Closed"],
  statusSelected: "Sourcing (8)",
  budget: ["Budget: Any Range", "Under KSh 5M", "KSh 5M – 10M", "KSh 10M – 20M", "KSh 20M+"],
  timeline: [
    "Timeline: All Horizons",
    "Immediate (< 7 Days)",
    "Within 30 Days",
    "60+ Days (Forward Order)",
  ],
  unmatchedCount: 6,
};

export type EnquiryListRow = {
  id: string;
  initials: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  date: string;
  status: string;
  tone: StatusTone;
};

export const enquiryListRows: EnquiryListRow[] = [
  {
    id: "ENQ-118", initials: "GN", name: "Grace Njeri", email: "g.njeri@example.co.ke",
    phone: "+254 7XX XXX XXX", subject: "2021 Toyota Harrier G Leather — availability",
    message: "Is the Harrier in your showroom still available? I would like to view it this weekend.",
    date: "27 Nov 2024", status: "New", tone: "info",
  },
  {
    id: "ENQ-117", initials: "PM", name: "Peter Muriuki", email: "p.muriuki@example.co.ke",
    phone: "+254 7XX XXX XXX", subject: "Finance options for a double-cab pickup",
    message: "Please share the asset finance options and deposit required for a Hilux double cab.",
    date: "27 Nov 2024", status: "Contacted", tone: "muted",
  },
  {
    id: "ENQ-116", initials: "AA", name: "Amina Abdalla", email: "a.abdalla@example.co.ke",
    phone: "+254 7XX XXX XXX", subject: "Trade-in valuation — 2016 Mazda CX-5",
    message: "I am upgrading to a larger SUV and would like a trade-in valuation for my CX-5.",
    date: "26 Nov 2024", status: "In Progress", tone: "warning",
  },
  {
    id: "ENQ-115", initials: "DK", name: "David Kariuki", email: "d.kariuki@example.co.ke",
    phone: "+254 7XX XXX XXX", subject: "Import request — Land Cruiser Prado TX-L",
    message: "Do you source Japan imports? Looking for a 2020–2022 Prado TX-L under 60,000 km.",
    date: "25 Nov 2024", status: "New", tone: "info",
  },
  {
    id: "ENQ-114", initials: "SW", name: "Susan Wairimu", email: "s.wairimu@example.co.ke",
    phone: "+254 7XX XXX XXX", subject: "Booking a test drive — Mercedes-Benz GLE",
    message: "Requesting a Saturday morning test drive for the GLE 300d if it is still in stock.",
    date: "24 Nov 2024", status: "Closed", tone: "muted",
  },
];

export type ReservationListRow = {
  id: string;
  initials: string;
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  holdNote: string;
  date: string;
  status: string;
  tone: StatusTone;
};

export const reservationListRows: ReservationListRow[] = [
  {
    id: "RES-2024-041", initials: "SC", name: "Sharon Chebet", email: "s.chebet@example.co.ke",
    phone: "+254 7XX XXX XXX", vehicle: "2020 – 2022 Toyota Harrier G Leather",
    holdNote: "Deposit KSh 500k received — bank transfer", date: "27 Nov 2024",
    status: "Reserved", tone: "warning",
  },
  {
    id: "RES-2024-040", initials: "JK", name: "Joseph Kamau", email: "j.kamau@example.co.ke",
    phone: "+254 7XX XXX XXX", vehicle: "2021 BMW X5 xDrive40i M Sport",
    holdNote: "Deposit pending verification — proof uploaded", date: "26 Nov 2024",
    status: "Awaiting deposit", tone: "info",
  },
  {
    id: "RES-2024-039", initials: "FO", name: "Fatma Omar", email: "f.omar@example.co.ke",
    phone: "+254 7XX XXX XXX", vehicle: "2021 Porsche Macan GTS",
    holdNote: "Showroom payment — cash or card", date: "25 Nov 2024",
    status: "Reserved", tone: "warning",
  },
  {
    id: "RES-2024-038", initials: "BM", name: "Brian Mutiso", email: "b.mutiso@example.co.ke",
    phone: "+254 7XX XXX XXX", vehicle: "2022 Toyota Hilux Double Cab GR Sport",
    holdNote: "Finance application — Sacco approval under review", date: "23 Nov 2024",
    status: "Confirmed", tone: "success",
  },
];

export type VehicleRequestRow = {
  id: string;
  initials: string;
  name: string;
  vip?: boolean;
  verified: boolean;
  phone: string;
  vehicle: string;
  vehicleSpec: string;
  swatch: string;
  colourLabel: string;
  budget: string;
  funding: string;
  note: string;
  tags: string[];
  status: string;
  tone: EnquiriesTone;
  statusNote: string;
  date: string;
  selected?: boolean;
  closed?: boolean;
};

// Swatch colours map to design tokens only (DESIGN.md Section 3.1); the colour
// name is always shown as text beside the swatch.
export const vehicleRequestRows: VehicleRequestRow[] = [
  {
    id: "REQ-2024-118", initials: "PN", name: "Dr. Patrick Ndung'u", vip: true, verified: true,
    phone: "+254 722 410 889", vehicle: "Toyota Land Cruiser Prado",
    vehicleSpec: "2020 – 2022 · TX-L or TZ-G", swatch: "bg-white border-stone",
    colourLabel: "Pearl White / Diesel", budget: "7.5M – 8.2M",
    funding: "Stanbic AF 80%",
    note: "Sunroof, leather interior, verified Japan import under 50,000km...",
    tags: ["Sunroof", "Leather", "<50k km"], status: "Sourcing", tone: "info",
    statusNote: "2 Matches in Stock", date: "26 Nov 2024", selected: true,
  },
  {
    id: "REQ-2024-117", initials: "MW", name: "Mary Wanjiku Gitau", verified: true,
    phone: "+254 733 890 124", vehicle: "Mercedes-Benz GLE 300d",
    vehicleSpec: "2021 · AMG Line Pack", swatch: "bg-ink border-ink",
    colourLabel: "Obsidian Black / Diesel", budget: "9.8M – 10.5M",
    funding: "Cash / Direct Wire",
    note: "Black on black, panoramic glass roof, digital cockpit, UK import...",
    tags: ["Pan Roof", "AMG"], status: "Found", tone: "success",
    statusNote: "Quotation sent", date: "25 Nov 2024",
  },
  {
    id: "REQ-2024-116", initials: "BO", name: "Eng. Brian Otieno", verified: true,
    phone: "+254 711 556 782", vehicle: "Lexus LX570 V8",
    vehicleSpec: "2019 – 2021 · 7-Seater Luxury", swatch: "bg-stone border-stone",
    colourLabel: "Sonic Titanium / Petrol", budget: "17.0M – 18.5M",
    funding: "NCBA Pre-Approved",
    note: "Mark Levinson sound system, rear entertainment screens, genuine low mileage...",
    tags: ["Mark Levinson", "7-Seats"], status: "Sourcing", tone: "info",
    statusNote: "Checking USS Tokyo", date: "24 Nov 2024",
  },
  {
    id: "REQ-2024-115", initials: "SC", name: "Sharon Chebet", verified: true,
    phone: "+254 701 234 567", vehicle: "Toyota Harrier G Leather",
    vehicleSpec: "2020 – 2022 · Progress / Hybrid", swatch: "bg-graphite border-graphite",
    colourLabel: "Dark Blue / Hybrid", budget: "4.8M – 5.4M",
    funding: "Deposit Paid KSh 500k",
    note: "Hybrid preferred, digital rearview mirror, clean 4.5+ auction grade sheet...",
    tags: ["Grade 4.5", "Hybrid"], status: "New", tone: "champagne",
    statusNote: "Assigned to Alex", date: "27 Nov 2024",
  },
  {
    id: "REQ-2024-114", initials: "JM", name: "Capt. James Mwangi", verified: true,
    phone: "+254 728 901 345", vehicle: "Porsche Cayenne Turbo",
    vehicleSpec: "2018 – 2020 · E-Hybrid or V8", swatch: "bg-mist border-mist",
    colourLabel: "Agate Grey / Hybrid", budget: "8.5M – 9.5M",
    funding: "Cash Verified",
    note: "Sport Chrono package, air suspension, full Porsche center service history...",
    tags: ["Chrono", "Air Susp."], status: "Found", tone: "success",
    statusNote: "Inspection in UK", date: "22 Nov 2024",
  },
  {
    id: "REQ-2024-113", initials: "HN", name: "Hassan Noor", verified: false,
    phone: "+254 720 678 910", vehicle: "Land Cruiser 300 ZX",
    vehicleSpec: "2021 – 2023 · 3.3L Twin Turbo Diesel", swatch: "bg-ink border-ink",
    colourLabel: "Attitude Black", budget: "19.0M – 20.5M",
    funding: "Corporate Lease",
    note: "Attitude Black, rear dual entertainment, delivered to Karen residence...",
    tags: ["Rear DVD", "ZX Trim"], status: "Closed", tone: "muted",
    statusNote: "Deal #DL-8802", date: "19 Nov 2024", closed: true,
  },
];

export const vehicleRequestTableFooter = {
  left: "Showing 1 to 6 of 14 requests",
  note: "Live Japanese auction feed linked (USS/TAA)",
};

export type InventoryMatch = {
  id: string;
  matchLabel: string;
  matchTone: "success" | "info";
  location: string;
  locationTone: "success" | "info";
  title: string;
  meta: string;
  price: string;
  priceNote: string;
  image: string;
  imageW: number;
  imageH: number;
  imageAlt: string;
  facts: { label: string; value: string; tone?: "warning" | "ink" }[];
  action: string;
  actionKind: "accent" | "secondary";
  featured?: boolean;
};

export const inventoryMatches: InventoryMatch[] = [
  {
    id: "KT-PRD-19", matchLabel: "98% Spec Match", matchTone: "success",
    location: "In Stock · Nairobi Yard", locationTone: "success",
    title: "2019 Toyota Land Cruiser Prado TZ-G",
    meta: "Stock ID: #KT-PRD-19 · 44,500 km",
    price: "KSh 7,650,000", priceNote: "(Within Budget)",
    image: "/images/admin-enquiries/match-prado-tzg.webp", imageW: 512, imageH: 286,
    imageAlt:
      "Front three-quarter view of a pristine 2019 Toyota Land Cruiser Prado TZ-G in pearl white exterior finish parked on showroom light tile floor with studio spotlights highlighting the sculpted hood and chrome front grille.",
    facts: [
      { label: "Key Specs:", value: "2.8L 1GD Diesel · Pearl White", tone: "ink" },
      { label: "Highlights:", value: "Beige Nappa Leather, Sunroof, Height Control", tone: "ink" },
    ],
    action: "Propose this Vehicle to Dr. Patrick",
    actionKind: "accent", featured: true,
  },
  {
    id: "SHP-2024-JP-109", matchLabel: "92% Match (Incoming)", matchTone: "info",
    location: "Mombasa Port Clearing", locationTone: "info",
    title: "2022 Prado TX-L 70th Anniversary",
    meta: "Shipment #SHP-2024-JP-109 · 28,000 km",
    price: "KSh 8,100,000", priceNote: "(Within Budget)",
    image: "/images/admin-enquiries/match-prado-txl.webp", imageW: 512, imageH: 279,
    imageAlt:
      "Luxury 2022 Toyota Land Cruiser Prado TX-L 70th Anniversary edition in attitude black mica finish showing custom Modellista aero body kit and darkened alloy wheels under bright sunny Mombasa container port backdrop.",
    facts: [
      { label: "Color Variation:", value: "Black Mica (Prefers Pearl White)", tone: "warning" },
      { label: "ETA Showroom:", value: "ETA 4 Days (Clearing KRA)", tone: "ink" },
    ],
    action: "Review Port Inspection Sheet",
    actionKind: "secondary",
  },
];

export const vehicleRequestDetail = {
  reference: "#REQ-2024-118",
  eyebrow: "Vehicle Request Details",
  title: "Toyota Land Cruiser Prado",
  customer: {
    initials: "PN",
    name: "Dr. Patrick Ndung'u",
    badge: "VIP Buyer",
    role: "Nairobi Hospital / Medical Director",
    phone: "+254 722 410 889",
    email: "p.ndungu@nairobihealth.org",
    previousPurchases: "1 (2015 Prado in 2019)",
  },
  timeline: "14-Day Timeline",
  specs: {
    trim: "TX-L or Top TZ-G",
    years: "2020 – 2022",
    budget: "KSh 7,500,000 – KSh 8,200,000",
    funding:
      "Funding: Pre-approved Stanbic Asset Finance (80%) + 20% Cash Equity",
    mustHaves: [
      "Sunroof mandatory",
      "Beige / Black Leather",
      "360° Multi-Terrain Camera",
      "Mileage <50,000 km",
      "Pearl White (070)",
    ],
  },
  note:
    "Client currently drives a 2015 Prado TX and wants a clean upgrade before December holidays. Approved facility ready for disbursement upon Proforma Invoice.",
  actions: {
    convert: "Convert to Deal Pipeline",
    statusOptions: [
      "Status: Sourcing (Active)",
      "Mark Found",
      "Awaiting Client Review",
      "Cancel Request",
    ],
    archive: "Archive",
    call: "Call Customer",
    whatsapp: "WhatsApp Chat",
  },
};

