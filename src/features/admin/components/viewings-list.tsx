import { AdminStatusPill } from "@/features/admin/components/admin-status-pill";
import type { AdminBookingRow } from "@/features/admin/queries";
import type { StatusTone } from "@/features/admin/mocks";

const STATUS_PRESENTATION: Record<
  AdminBookingRow["status"],
  { label: string; tone: StatusTone }
> = {
  CONFIRMED: { label: "Confirmed", tone: "success" },
  PENDING: { label: "Requested", tone: "warning" },
  COMPLETED: { label: "Completed", tone: "ink" },
  CANCELLED: { label: "Cancelled", tone: "muted" },
};

function formatBookingDate(value: string): string {
  return new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ViewingsList({
  bookings,
  emptyMessage,
}: {
  bookings: AdminBookingRow[];
  emptyMessage: string;
}) {
  return (
    <>
      <p aria-live="polite" className="mb-3 font-body text-small text-slate">
        {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
      </p>
      <div className="overflow-x-auto rounded-md border border-stone bg-white">
        <table aria-label="Viewing appointments" className="w-full text-left">
          <thead>
            <tr className="border-b border-stone bg-ivory">
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Date &amp; Time
              </th>
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Customer
              </th>
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Vehicle
              </th>
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Contact
              </th>
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-body text-small font-medium text-slate">
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center font-body text-small text-slate">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              bookings.map((booking) => {
                const status = STATUS_PRESENTATION[booking.status];
                return (
                  <tr key={booking.id} className="border-b border-stone last:border-0">
                    <td className="whitespace-nowrap px-4 py-4 font-body text-small text-ink">
                      {formatBookingDate(booking.date)}
                    </td>
                    <td className="px-4 py-4 font-body text-small text-ink">
                      {booking.customerName}
                    </td>
                    <td className="px-4 py-4 font-body text-small text-ink">
                      {booking.vehicle.year} {booking.vehicle.make} {booking.vehicle.model}
                    </td>
                    <td className="px-4 py-4 font-body text-small text-slate">
                      <p>{booking.customerPhone}</p>
                      <p>{booking.customerEmail}</p>
                    </td>
                    <td className="px-4 py-4">
                      <AdminStatusPill label={status.label} tone={status.tone} />
                    </td>
                    <td className="px-4 py-4 font-body text-small text-slate">
                      {booking.notes ?? "No notes recorded."}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
