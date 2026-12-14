import React from "react";
import { CalendarDays, Tickets, IndianRupee, Armchair } from "lucide-react";
import type { Show } from "./client";
export type ManagedEvent = Show & { booked: number; value: string };
const amount = (value: string) => {
  const [whole, part = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
};
function currency(value: bigint) {
  return (
    "₹" +
    (value / 100n).toLocaleString("en-IN") +
    (value % 100n ? "." + String(value % 100n).padStart(2, "0") : "")
  );
}
export function Metrics({ events }: { events: ManagedEvent[] }) {
  const booked = events.reduce((sum, e) => sum + e.booked, 0);
  const left = events.reduce((sum, e) => sum + e.seats, 0);
  const value = events.reduce((sum, e) => sum + amount(e.value), 0n);
  return (
    <section aria-label="All events overview" className="metrics">
      {[
        { icon: CalendarDays, label: "All events", value: events.length },
        { icon: Tickets, label: "Tickets booked", value: booked },
        { icon: Armchair, label: "Seats left", value: left },
        { icon: IndianRupee, label: "Booking value", value: currency(value) },
      ].map(({ icon: Icon, label, value }) => (
        <div key={label}>
          <span>
            <Icon />
            {label}
          </span>
          <strong>{value.toLocaleString("en-IN")}</strong>
        </div>
      ))}
    </section>
  );
}
export function Occupancy({ event }: { event: ManagedEvent }) {
  const capacity = event.seats + event.booked;
  return (
    <div className="occupancy">
      <div>
        <b>
          {event.booked} / {capacity} booked
        </b>
        <span>{currency(amount(event.value))}</span>
      </div>
      <progress
        aria-label={"Tickets booked for " + event.name}
        value={event.booked}
        max={capacity || 1}
      />
    </div>
  );
}
