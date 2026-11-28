import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Cog,
  Fuel,
  Gauge,
  HeartHandshake,
  MapPin,
  Mountain,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { VehicleCardData } from "@/components/shared/vehicle-card";

// MOCK: SAMPLE content for the Vehicle Detail screen (DESIGN.md Screen 3),
// taken from the Stitch export docs/design/vehicle-detail.json. Clearly fake
// demo data per DESIGN.md Section 0.7 — replace with feature queries when the
// backend contract (features/vehicles) is ready.

export type VehicleDetailImage = { src: string; alt: string; label: string };
export type VehicleDetailHighlight = { icon: LucideIcon; title: string; text: string };
export type VehicleDetailSpecRow = { label: string; value: string; tone?: "success" | "muted" };
export type VehicleDetailFeatureGroup = { icon: LucideIcon; title: string; items: string[] };
export type VehicleDetailQuickSpec = { icon: LucideIcon; label: string; value: string };
export type VehicleDetailTrustPoint = { icon: LucideIcon; text: string };

export const vehicleDetailMock = {
  reference: "KHS-2021-LD110",
  importLine: "Import Year: 2024 · Direct UK Sourcing",
  status: "in_stock" as const,
  statusLine: "In Stock · Immediate Handover",
  inspectedLabel: "160-Point Inspected",
  verificationBar: {
    label: "VERIFIED INVENTORY · SHOWROOM VIEWINGS AVAILABLE TODAY",
    items: ["KEBS Cleared", "NTSA TIMS Ready", "160-Point Inspected"] as const,
  },
  title: "2021 Land Rover Defender 110 D300 HSE",
  price: 14800000,
  priceNote: "Negotiable on viewing",
  monthlyFrom: "KSh 245,000 / mo",
  reserveLabel: "Reserve Vehicle (KSh 100,000)",
  viewingLabel: "Schedule Showroom Viewing",
  gallery: {
    cover: {
      src: "/images/vehicle-detail/gallery-cover.webp",
      alt: "Modern studio shot of a 2021 Land Rover Defender 110 D300 HSE finished in Fuji White with Santorini Black gloss contrast roof and black styling pack. Editorial automotive lighting on clean neutral grey concrete floor, ultra-high resolution vehicle showcase with razor-sharp reflection lines.",
      label: "1 / 5 Curated Angles",
    } satisfies VehicleDetailImage,
    angles: [
      {
        src: "/images/vehicle-detail/gallery-front.webp",
        alt: "Front three-quarter view of the Land Rover Defender 110 in Fuji white with dark tinted matrix LED headlights and satin dark wheels against modern architectural warehouse backdrop.",
        label: "1 / 5 Curated Angles",
      },
      {
        src: "/images/vehicle-detail/gallery-rear.webp",
        alt: "Rear profile of Land Rover Defender 110 showing spare wheel carrier on side-hinged tailgate, iconic vertical LED tail lights and gloss black bumper accents.",
        label: "2 / 5 Curated Angles",
      },
      {
        src: "/images/vehicle-detail/gallery-cabin.webp",
        alt: "Cabin view of Ebony Windsor leather interior cockpit of Defender 110, showing cross-car magnesium beam, center console refrigerator compartment and high-grade stitching.",
        label: "3 / 5 Curated Angles",
      },
      {
        src: "/images/vehicle-detail/gallery-cockpit.webp",
        alt: "High-definition driver cockpit display and 11.4 inch Pivi Pro infotainment screen of the Defender, displaying 3D terrain guidance and surround camera view.",
        label: "4 / 5 Curated Angles",
      },
      {
        src: "/images/vehicle-detail/gallery-roof.webp",
        alt: "Interior looking upward through the sliding panoramic glass roof of the Defender 110, highlighting generous daylight illumination and suedecloth headlining.",
        label: "5 / 5 Curated Angles",
      },
    ] satisfies VehicleDetailImage[],
  },
  overview: {
    eyebrow: "Vehicle Overview",
    title: "Curated British Engineering & Capability",
    paragraphs: [
      "Imported directly under strict private commission, this 2021 Land Rover Defender 110 D300 HSE represents the definitive modern duality of extreme all-terrain engineering and executive grand-touring refinement. Finished in immaculate Fuji White juxtaposed with the Santorini Black Exterior Pack, it features the acclaimed Ingenium 3.0-litre twin-turbocharged inline-6 diesel engine mated to a mild-hybrid 48V electrical architecture.",
      "Sourced with verified single-ownership provenance and a spotless main-agent Land Rover servicing history from the United Kingdom. Prior to landing at our showroom, this vehicle completed a stringent 160-point mechanical integrity evaluation, verified zero-accident telemetry, full KRA customs duty clearance, and Kenya Bureau of Standards (KEBS) pre-export certification. Complete logbook conveyance is prepared for seamless transfer via NTSA TIMS.",
    ],
  },
  highlights: [
    {
      icon: Gauge,
      title: "JEVIC Authenticated",
      text: "28,450 original kilometers certified by independent pre-export odometer testing.",
    },
    {
      icon: ShieldCheck,
      title: "Zero Accident History",
      text: "Clean title guarantee with verified structural integrity and original factory panels.",
    },
    {
      icon: CheckCircle2,
      title: "KRA Duty Paid",
      text: "Full tax clearance certified. Ready for immediate assignment on NTSA TIMS platform.",
    },
    {
      icon: HeartHandshake,
      title: "6-Month Warranty",
      text: "Complimentary mechanical drivetrain warranty backed by authorized service partners.",
    },
  ] satisfies VehicleDetailHighlight[],
  specs: {
    eyebrow: "OEM Build Sheet",
    title: "Technical Specifications",
    columns: [
      [
        { label: "Make & Model", value: "Land Rover Defender 110" },
        { label: "Trim Specification", value: "D300 HSE AWD" },
        { label: "Model Year", value: "2021" },
        { label: "Mileage", value: "28,450 km (Verified JEVIC)", tone: "success" },
        { label: "Transmission", value: "8-Speed Automatic CommandShift" },
        { label: "Engine Capacity", value: "2,996 cc (3.0L Twin-Turbo Diesel)" },
        { label: "Power Output", value: "296 hp @ 4,000 rpm (650 Nm)" },
      ],
      [
        { label: "Drivetrain", value: "AWD with Terrain Response 2" },
        { label: "Exterior Paint", value: "Fuji White w/ Gloss Black Pack" },
        { label: "Interior Upholstery", value: "Ebony Windsor Leather" },
        { label: "Seating Capacity", value: "5 Executive Seats" },
        { label: "Fuel Consumption", value: "8.6 L / 100 km (Combined)" },
        { label: "Suspension", value: "Electronic Air with Adaptive Dynamics" },
        { label: "Chassis / VIN", value: "SALWR2V48MA****** [Provided]", tone: "muted" },
      ],
    ] satisfies readonly (readonly VehicleDetailSpecRow[])[],
  },
  equipment: {
    eyebrow: "Equipment & Options",
    title: "Factory Installed Amenities",
    groups: [
      {
        icon: SlidersHorizontal,
        title: "Comfort & Tech",
        items: [
          '11.4" Curved Pivi Pro Touchscreen',
          "Meridian 700W Surround Sound (14 Spk)",
          "Apple CarPlay & Android Auto Wireless",
          "3D Surround Camera & ClearSight View",
          "Tri-Zone Climate Control + Rear Chiller",
        ],
      },
      {
        icon: Mountain,
        title: "Capability & Dynamics",
        items: [
          "Configurable Terrain Response 2",
          "Electronic Active Rear Differential",
          "Adaptive Air Suspension System",
          '20" Style 5095 Diamond Turned Alloys',
          "Wade Sensing Radar (900mm rating)",
        ],
      },
      {
        icon: Shield,
        title: "Safety & Driver Assist",
        items: [
          "Adaptive Cruise Control with Stop/Go",
          "Blind Spot Assist & Rear Traffic Monitor",
          "Lane Keep Assist with Steering Feedback",
          "Autonomous Emergency Braking",
          "Traffic Sign Recognition & Limiter",
        ],
      },
    ] satisfies VehicleDetailFeatureGroup[],
  },
  dossier: {
    title: "Complete Vehicle Dossier",
    readiness: "100% Ready",
    text: "Contains original KRA Custom Entry declarations, KEBS Certificate of Conformity, UK HPI Gold clear report, and verified maintenance logs.",
    action: "Download Dossier (PDF)",
  },
  quickSpecs: [
    { icon: CalendarDays, label: "Year", value: "2021" },
    { icon: Gauge, label: "Mileage", value: "28,450 km" },
    { icon: Fuel, label: "Fuel", value: "Diesel (3.0L)" },
    { icon: Cog, label: "Gearbox", value: "Automatic" },
  ] satisfies VehicleDetailQuickSpec[],
  finance: {
    label: "Finance options",
    title: "Indicative Financing Terms",
    lines: [
      "Asset Price: KSh 14,800,000",
      "20% Deposit: KSh 2,960,000",
      "Tenor: 48 to 60 Months",
      "Indicative EMI: Approx. KSh 245,000 / month",
    ],
    footnote: "Subject to bank credit assessment.",
  },
  trustPoints: [
    { icon: BadgeCheck, text: "Fully refundable reservation deposit within 24h" },
    { icon: MapPin, text: "Viewing: KHANS TRADING Ltd showroom, [ADDRESS]" },
    { icon: ArrowLeftRight, text: "Same-day digital logbook assignment on NTSA TIMS" },
  ] satisfies VehicleDetailTrustPoint[],
  similar: {
    eyebrow: "Curated Inventory",
    title: "Similar Executive Vehicles",
    description: "Other premium four-wheel-drives and luxury SUVs ready for inspection.",
    viewAllLabel: "Explore All 38 Vehicles",
  },
};

// MOCK: similar-vehicle cards shown at the bottom of the screen (export sample).
export const similarVehicles: VehicleCardData[] = [
  {
    slug: "toyota-land-cruiser-prado-tz-g-2020",
    make: "Toyota",
    model: "Land Cruiser Prado",
    trim: "TZ-G",
    year: 2020,
    price: 9200000,
    status: "in_stock",
    image: "/images/vehicle-detail/similar-prado.webp",
    imageAlt:
      "2020 Toyota Land Cruiser Prado TZ-G in pearl white with full body styling, chrome grille accents, and premium 19-inch split alloy wheels parked outdoors on high-end driveway.",
    mileageKm: 38000,
    transmission: "Automatic",
    fuelType: "Diesel",
    engineCc: 2800,
    photoCount: 8,
  },
  {
    slug: "mercedes-benz-gle-400d-amg-line-2019",
    make: "Mercedes-Benz",
    model: "GLE 400d",
    trim: "AMG Line",
    year: 2019,
    price: 11800000,
    status: "in_stock",
    image: "/images/vehicle-detail/similar-gle.webp",
    imageAlt:
      "2019 Mercedes-Benz GLE 400d AMG Line in Obsidian Black metallic finish, diamond radiator grille, multistream LED lights, elegant showroom spotlighting.",
    mileageKm: 32500,
    transmission: "Automatic",
    fuelType: "Diesel",
    engineCc: 2925,
    photoCount: 8,
  },
  {
    slug: "porsche-cayenne-e-hybrid-2020",
    make: "Porsche",
    model: "Cayenne",
    trim: "E-Hybrid",
    year: 2020,
    price: 13900000,
    status: "reserved",
    image: "/images/vehicle-detail/similar-cayenne.webp",
    imageAlt:
      "2020 Porsche Cayenne E-Hybrid in Dolomite Silver with Acid Green brake calipers, RS Spyder design wheels, luxury editorial lighting.",
    mileageKm: 24000,
    transmission: "Automatic",
    fuelType: "Hybrid",
    engineCc: 2995,
    photoCount: 8,
  },
  {
    slug: "range-rover-sport-hse-dynamic-2021",
    make: "Range Rover",
    model: "Sport",
    trim: "HSE Dynamic",
    year: 2021,
    price: 16500000,
    status: "new_arrival",
    image: "/images/vehicle-detail/similar-sport.webp",
    imageAlt:
      "2021 Range Rover Sport HSE Dynamic in Carpathian Grey metallic with black pack, red Brembo calipers, 21-inch gloss black rims on wet tarmac.",
    mileageKm: 22100,
    transmission: "Automatic",
    fuelType: "Petrol",
    engineCc: 3000,
    photoCount: 8,
  },
];
