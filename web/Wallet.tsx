import React from "react";
import { type Show, type Booking, type Panel, date, money } from "./client";
export function Wallet({
  orders,
  open,
}: {
  orders: Booking[];
  open: (p: Panel, e: Show, b: Booking) => void;
}) {
  return (
    <>
      {!orders.length && <p>No bookings yet.</p>}
      {orders.map((b) => (
        <article className="row" key={b.id}>
          <img src={"/" + b.event.art + ".webp"} alt="" />
          <div className="flex-1">
            <small
              className={
                b.status === "CANCELLED" ? "text-gray-500" : "text-emerald-700"
              }
            >
              {b.status}
            </small>
            <h3>{b.event.name}</h3>
            <p>
              {date(b.event.startsAt)} · {b.event.venue}
            </p>
            <p>
              {b.tickets} × {money(b.unitPrice)} · Booked {date(b.bookedAt)}
            </p>
            <small>#{b.id.slice(0, 8)}</small>
          </div>
          <b>{money(b.total)}</b>
          {b.status === "CONFIRMED" &&
            Date.parse(b.event.startsAt) > Date.now() && (
              <button
                className="outlineBtn"
                onClick={() => open("Cancel", b.event, b)}
              >
                Cancel
              </button>
            )}
        </article>
      ))}
    </>
  );
}
