import { notFound } from "next/navigation";
import {
  Car,
  Clock,
  Coffee,
  Headphones,
  MapPin,
  MessageCircle,
  Phone,
  Timer,
  UserCheck,
} from "lucide-react";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { formatCurrency } from "@/lib/format";
import { getVehicleBySlug } from "@/lib/vehicles";
import {
  StandaloneBookingForm,
  type StandaloneBookingSelection,
} from "@/features/booking/components/standalone-booking-form";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "Book a Car Viewing in Mombasa",
  "Arrange a vehicle viewing or test drive with KHANS TRADING Ltd in Mombasa, Kenya.",
  "/book-viewing",
);

// DESIGN.md Screen 6C — standalone Book a Viewing screen
// (docs/design/book-viewing-standalone.json). Server Component: the hero, the
// booking card shell and the showroom information card render here; every
// interactive part of the form lives in the single client leaf
// StandaloneBookingForm. Vehicle, date and time data is the labelled SAMPLE
// mock in features/booking/mocks.ts unless a vehicleId query selects a real
// catalogue vehicle. The shared (public) layout provides the site header,
// <main> landmark and footer.

const trustItems = [
  {
    icon: UserCheck,
    title: "Dedicated Client Advisor",
    note: "One-on-one tailored consultation",
  },
  {
    icon: Timer,
    title: "Unrushed 60-Min Inspection",
    note: "Full ramp, diagnostics & road access",
  },
  {
    icon: Coffee,
    title: "Complimentary Hospitality",
    note: "Private lounge refreshments",
  },
];

const progressSteps = ["Appointment Setup", "Schedule", "Client Dossier"];

const vehicleSlugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);

type BookViewingStandalonePageProps = {
  searchParams: { vehicleId?: string | string[] };
};

export default async function BookViewingStandalonePage({
  searchParams,
}: BookViewingStandalonePageProps) {
  let selectedVehicle: StandaloneBookingSelection | undefined;

  if (searchParams.vehicleId !== undefined) {
    const parsedVehicleId = vehicleSlugSchema.safeParse(searchParams.vehicleId);
    if (!parsedVehicleId.success) notFound();

    const vehicle = await getVehicleBySlug(parsedVehicleId.data);
    if (!vehicle) notFound();

    const price = vehicle.price > 0 ? formatCurrency(vehicle.price) : "Ask for price";
    const mileage =
      vehicle.mileageKm > 0
        ? `${vehicle.mileageKm.toLocaleString("en-KE")} km`
        : "Mileage not recorded";
    selectedVehicle = {
      id: vehicle.slug,
      optionLabel: `${vehicle.title} — ${price}`,
      title: vehicle.title,
      price,
      specs: `${vehicle.year} · ${vehicle.fuelType} · ${vehicle.transmission} · ${mileage}`,
      stock: `Ref: ${vehicle.reference}`,
      status: vehicle.gallery.statusLine,
      image: vehicle.gallery.cover.src || undefined,
      imageAlt: vehicle.gallery.cover.alt,
    };
  }

  return (
    <div className="flex w-full flex-col">
      {/* Atmospheric hero */}
      <section className="relative overflow-hidden bg-ink py-16 text-white lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-10">
          <svg className="h-full w-full text-white" aria-hidden="true">
            <defs>
              <pattern
                id="book-viewing-grid"
                height="48"
                width="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.75"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#book-viewing-grid)" />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-full max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-champagne/10 blur-3xl"
        />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-6 text-center lg:px-8">
          <div className="mb-4 inline-flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-champagne" />
            <span className="font-body text-eyebrow uppercase text-champagne">
              Private Showroom &amp; Test Drive
            </span>
            <span aria-hidden="true" className="h-px w-8 bg-champagne" />
          </div>
          <h1 className="mb-5 max-w-3xl font-heading text-h1 text-white lg:text-h1-lg">
            Schedule a Private Viewing
          </h1>
          <p className="mb-12 max-w-2xl font-body text-body-l text-stone lg:text-body-l-lg">
            Experience our curated collection firsthand in a discreet, private
            appointment with an executive client advisor at our Nairobi showroom.
          </p>
          <div className="grid w-full max-w-4xl grid-cols-1 gap-4 border-t border-graphite pt-8 md:grid-cols-3 lg:gap-6">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-4 rounded-md bg-graphite/60 p-4 text-left backdrop-blur-sm"
                >
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-ink text-champagne">
                    <Icon aria-hidden="true" className="size-6" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h2 className="font-body text-button text-white">{item.title}</h2>
                    <p className="font-body text-caption text-mist">{item.note}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Centered booking card */}
      <section className="w-full bg-ivory py-14 sm:py-18 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="relative z-10 -mt-12 rounded-md border border-stone bg-white p-6 shadow-md sm:p-10 lg:-mt-16 lg:p-12">
            <ol
              aria-label="Booking progress"
              className="mb-8 flex flex-wrap items-center gap-3 border-b border-stone pb-8 sm:gap-6"
            >
              {progressSteps.map((title, index) => (
                <li key={title} className="flex items-center gap-3 sm:gap-6">
                  {index > 0 ? (
                    <span aria-hidden="true" className="hidden h-px w-12 bg-stone sm:block" />
                  ) : null}
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={
                        index === 0
                          ? "flex size-8 items-center justify-center rounded-full bg-ink font-body text-caption text-white"
                          : "flex size-8 items-center justify-center rounded-full bg-stone font-body text-caption text-ink"
                      }
                    >
                      {index + 1}
                    </span>
                    <span
                      className={
                        index === 0
                          ? "font-body text-button text-ink"
                          : "font-body text-button text-slate"
                      }
                    >
                      {title}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <StandaloneBookingForm selectedVehicle={selectedVehicle} />
          </div>
        </div>
      </section>

      {/* Showroom location and concierge amenities */}
      <section className="w-full bg-ivory pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-md bg-white p-8 shadow-sm lg:p-10">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="flex flex-col">
                <div className="mb-4 flex size-10 items-center justify-center rounded-sm bg-ivory text-ink">
                  <MapPin aria-hidden="true" className="size-6" strokeWidth={1.5} />
                </div>
                <h2 className="mb-2 font-heading text-h3">Our Nairobi Showroom</h2>
                <p className="mb-3 font-body text-small text-slate">{siteConfig.address}</p>
                <p className="mt-auto inline-flex items-center gap-2 font-body text-caption text-champagne-dark">
                  <Car aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  Valet Parking &amp; Security Provided
                </p>
              </div>

              <div className="flex flex-col">
                <div className="mb-4 flex size-10 items-center justify-center rounded-sm bg-ivory text-ink">
                  <Clock aria-hidden="true" className="size-6" strokeWidth={1.5} />
                </div>
                <h2 className="mb-2 font-heading text-h3">Operating Hours</h2>
                <p className="mb-3 font-body text-small text-slate">{siteConfig.openingHours}</p>
                <p className="mt-auto inline-flex items-center gap-2 font-body text-caption text-slate">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  Showroom open today for viewing
                </p>
              </div>

              <div className="flex flex-col">
                <div className="mb-4 flex size-10 items-center justify-center rounded-sm bg-ivory text-ink">
                  <Headphones aria-hidden="true" className="size-6" strokeWidth={1.5} />
                </div>
                <h2 className="mb-2 font-heading text-h3">Need Immediate Service?</h2>
                <p className="mb-4 font-body text-small text-slate">
                  Prefer speaking directly with the duty director before reserving?
                </p>
                <div className="mt-auto flex flex-col gap-2">
                  <a
                    href={siteConfig.links.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-sm bg-stone/40 px-4 font-body text-button text-ink transition-colors hover:bg-stone"
                  >
                    <MessageCircle aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
                    WhatsApp Concierge
                  </a>
                  <a
                    href={siteConfig.links.phone}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 font-body text-small text-slate transition-colors hover:text-ink"
                  >
                    <Phone aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    Call {siteConfig.phone}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
