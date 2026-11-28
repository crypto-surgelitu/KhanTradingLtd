// MOCK: Book a Viewing screen sample data — clearly labelled placeholder
// content per DESIGN.md Section 0.7 and AGENTS.md Section 2.4, mirroring the
// approved Stitch export (docs/design/book-viewing.json). Replace with the
// viewing-availability + booking action contract when the backend lands.

export type DaySlot = { day: string; num: string; status: "Available" | "Selected" | "Booked" };

export const bookingDaySlots: DaySlot[] = [
  { day: "Thu", num: "28", status: "Available" },
  { day: "Fri", num: "29", status: "Selected" },
  { day: "Sat", num: "30", status: "Available" },
  { day: "Sun", num: "01", status: "Booked" },
  { day: "Mon", num: "02", status: "Available" },
  { day: "Tue", num: "03", status: "Available" },
  { day: "Wed", num: "04", status: "Available" },
];

export const bookingMorningSlots = [
  { time: "09:30 AM", selected: false },
  { time: "11:00 AM", selected: true },
  { time: "11:45 AM", selected: false },
  { time: "12:30 PM", selected: false },
];

export const bookingAfternoonSlots = [
  { time: "02:00 PM", selected: false },
  { time: "03:30 PM", selected: false },
  { time: "05:00 PM", selected: false },
  { time: "06:00 PM", selected: false },
];

export const bookingVehicleSummary = {
  status: "in_stock",
  stockRef: "Stock Ref: KT-PRD-19",
  title: "2019 Toyota Land Cruiser Prado TZ-G",
  specs: "2.8L Diesel · Automatic · 42,000 km · Pearl White",
  priceLabel: "Dealership Price",
  price: "KSh 7,650,000",
  location: "[ADDRESS], Nairobi, Kenya",
  hoursSecondLine: "Sunday: Strictly by Appointment",
  desk: "Showroom Desk",
  image: "/images/book-viewing/vehicle-land-cruiser-prado.webp",
  imageAlt: "Pristine white 2019 Toyota Land Cruiser Prado TZ-G parked in a minimalist luxury automotive showroom with soft architectural daylighting, showcasing front three-quarters angle, high-gloss pearl metallic finish, immaculate LED headlights, and pristine alloy wheels.",
} as const;

export const bookingConfirmation = {
  ref: "BK-2024-PRD-882",
  type: "Test Drive & Inspection",
  when: "Friday, 29th Nov 2024 at 11:00 AM EAT",
  host: "Alex Kariuki",
  hostRole: "Senior Concierge · KHANS TRADING Ltd.",
  dispatchPhone: "+254 712 345 678",
} as const;

// MOCK: Standalone /book-viewing screen sample data — clearly labelled
// placeholder content per DESIGN.md Section 0.7 and AGENTS.md Section 2.4,
// mirroring the approved Stitch export (docs/design/book-viewing-standalone.json).
// Replace with the viewing-availability and booking-action contract when the
// backend lands (docs/TASKS.md).

export type StandaloneBookingVehicle = {
  id: string;
  optionLabel: string;
  title: string;
  price: string;
  specs: string;
  stock: string;
  status: string;
};

export const standaloneBookingVehicles: StandaloneBookingVehicle[] = [
  {
    id: "defender",
    optionLabel: "2021 Land Rover Defender 110 D300 HSE — KSh 14,800,000",
    title: "2021 Land Rover Defender 110 D300 HSE",
    price: "KSh 14.80M",
    specs: "3.0L Twin-Turbo Diesel • 36,400 km • Automatic AWD",
    stock: "Stock #KT-841",
    status: "In Westlands Showroom",
  },
  {
    id: "prado",
    optionLabel: "2019 Toyota Land Cruiser Prado TZ-G — KSh 9,200,000",
    title: "2019 Toyota Land Cruiser Prado TZ-G",
    price: "KSh 9.20M",
    specs: "2.8L Clean Diesel • 44,000 km • Modellista Kit • Sunroof",
    stock: "Stock #KT-792",
    status: "In Westlands Showroom",
  },
  {
    id: "gle",
    optionLabel: "2019 Mercedes-Benz GLE 400d AMG Line — KSh 11,800,000",
    title: "2019 Mercedes-Benz GLE 400d AMG Line",
    price: "KSh 11.80M",
    specs: "3.0L Inline-6 Turbo • 29,100 km • 7 Seater • Burmester Audio",
    stock: "Stock #KT-805",
    status: "In Westlands Showroom",
  },
  {
    id: "cayenne",
    optionLabel: "2020 Porsche Cayenne E-Hybrid — KSh 13,900,000",
    title: "2020 Porsche Cayenne E-Hybrid",
    price: "KSh 13.90M",
    specs: "3.0L V6 Hybrid • 31,500 km • Sport Chrono • Air Suspension",
    stock: "Stock #KT-812",
    status: "In Westlands Showroom",
  },
  {
    id: "consultation",
    optionLabel: "General Showroom Tour / Executive Sourcing Consultation",
    title: "General Executive Sourcing Consultation",
    price: "Bespoke",
    specs: "Private Lounge Discussion • Direct UK & Japan Import Advisory",
    stock: "Advisory Service",
    status: "Private Suite Reserved",
  },
];

export type StandaloneBookingDay = {
  day: string;
  num: string;
  label: string;
  availability: "available" | "limited" | "unavailable";
};

export const standaloneBookingMonth = "October 2025";

export const standaloneBookingDays: StandaloneBookingDay[] = [
  { day: "Mon", num: "20", label: "Mon 20 Oct", availability: "available" },
  { day: "Tue", num: "21", label: "Tue 21 Oct", availability: "available" },
  { day: "Wed", num: "22", label: "Wed 22 Oct", availability: "available" },
  { day: "Thu", num: "23", label: "Thu 23 Oct", availability: "available" },
  { day: "Fri", num: "24", label: "Fri 24 Oct", availability: "available" },
  { day: "Sat", num: "25", label: "Sat 25 Oct", availability: "limited" },
  { day: "Sun", num: "26", label: "Sun 26 Oct", availability: "unavailable" },
];

export const standaloneBookingTimeSlots = [
  "10:00 AM",
  "11:30 AM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
];

export const standaloneBookingLanguages = [
  "English (Primary Executive Advisory)",
  "Kiswahili",
  "First Available Senior Consultant",
];
