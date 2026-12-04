import { Mail, Phone } from "lucide-react";
import type { AdminBookingRow } from "@/features/admin/queries";

const bookingStatusLabels: Record<AdminBookingRow["status"], string> = {
  CONFIRMED: "Confirmed",
  PENDING: "Requested",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function ViewingsDrawer({ booking }: { booking: AdminBookingRow | null }) {
  return (
    <aside aria-label="Booking details" className="flex flex-col gap-6 lg:sticky lg:top-28">
      <div className="flex flex-col gap-5 rounded-md border border-stone bg-white p-6">
        <div className="flex flex-col gap-1">
          <p className="font-body text-caption text-slate">Latest booking this week</p>
          <h2 className="font-heading text-h3 lg:text-h3-lg">Booking details</h2>
        </div>

        {booking ? (
          <>
            <p className="inline-flex w-fit items-center rounded-full bg-stone px-2.5 py-1 font-body text-caption text-slate">
              {bookingStatusLabels[booking.status]}
            </p>
            <div className="flex flex-col gap-1">
              <h3 className="font-body text-eyebrow uppercase text-champagne-dark">Date and time</h3>
              <p className="font-body text-small text-ink">
                {new Date(booking.date).toLocaleString("en-KE", {
                  timeZone: "Africa/Nairobi",
                  dateStyle: "full",
                  timeStyle: "short",
                })}
              </p>
            </div>
            <div className="flex flex-col gap-2 border-t border-stone pt-4">
              <h3 className="font-body text-eyebrow uppercase text-champagne-dark">Customer</h3>
              <p className="font-body text-small font-medium text-ink">{booking.customerName}</p>
              <a
                href={`tel:${booking.customerPhone}`}
                className="inline-flex min-h-11 items-center gap-2 font-body text-small text-slate hover:text-ink"
              >
                <Phone aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {booking.customerPhone}
              </a>
              <a
                href={`mailto:${booking.customerEmail}`}
                className="inline-flex min-h-11 items-center gap-2 font-body text-small text-slate hover:text-ink"
              >
                <Mail aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {booking.customerEmail}
              </a>
            </div>
            <div className="flex flex-col gap-2 border-t border-stone pt-4">
              <h3 className="font-body text-eyebrow uppercase text-champagne-dark">Vehicle</h3>
              <p className="font-body text-small text-ink">
                {booking.vehicle.year} {booking.vehicle.make} {booking.vehicle.model}
              </p>
            </div>
            <div className="flex flex-col gap-2 border-t border-stone pt-4">
              <h3 className="font-body text-eyebrow uppercase text-champagne-dark">Booking notes</h3>
              <p className="font-body text-small text-slate">{booking.notes || "No notes recorded."}</p>
            </div>
          </>
        ) : (
          <p className="font-body text-small text-slate">No booking scheduled for this week.</p>
        )}
      </div>
    </aside>
  );
}
