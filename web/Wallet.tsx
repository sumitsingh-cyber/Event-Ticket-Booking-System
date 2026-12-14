import React from "react";
import {
  CalendarDays,
  CalendarPlus,
  MapPin,
  Printer,
  Tickets,
  CheckCircle2,
} from "lucide-react";
import {
  type Booking,
  type Show,
  type Panel,
  date,
  money,
  hasStarted,
} from "./client";
import { calendarLink } from "./calendar";
import "./passes.css";

type Props = {
  orders: Booking[];
  open: (p: Panel, e: Show, b: Booking) => void;
};
function printTicket(id: string) {
  const pass = document.getElementById("pass-" + id);
  if (!pass) return;
  pass.classList.add("printing");
  window.addEventListener(
    "afterprint",
    () => pass.classList.remove("printing"),
    { once: true },
  );
  window.print();
}
export function Wallet({ orders, open }: Props) {
  if (!orders.length) return <p>No bookings yet.</p>;
  return (
    <div className="wallet">
      {orders.map((b) => {
        const active = b.status === "CONFIRMED" && !hasStarted(b.event);
        return (
          <article
            id={"pass-" + b.id}
            className={"pass " + (active ? "" : "inactive")}
            key={b.id}
          >
            <div className="passPhoto">
              <img src={"/" + b.event.art + ".webp"} alt="" />
              <span>
                <Tickets />
                Gatherly
              </span>
            </div>
            <div className="passInfo">
              <div className="flex items-center gap-3 flex-wrap">
                <small className="passState">
                  {active && <CheckCircle2 />}
                  {b.status}
                </small>
                <small>{b.event.code}</small>
              </div>
              <h3>{b.event.name}</h3>
              <p>
                <CalendarDays />
                {date(b.event.startsAt)} ·{" "}
                {new Date(b.event.startsAt).getFullYear()}
              </p>
              <p>
                <MapPin />
                {b.event.venue}
              </p>
              <p className="bookedOn">
                {money(b.unitPrice)} each &middot; Booked {date(b.bookedAt)}
              </p>
              {active && (
                <div className="passActions">
                  <a
                    download={"Gatherly-" + b.event.code + ".ics"}
                    href={calendarLink(b)}
                  >
                    <CalendarPlus />
                    Add to calendar
                  </a>
                  <button onClick={() => printTicket(b.id)}>
                    <Printer />
                    Print ticket
                  </button>
                  <button onClick={() => open("Cancel", b.event, b)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <div className="stub">
              <div>
                <small>Admission</small>
                <strong>
                  {b.tickets} {b.tickets === 1 ? "ticket" : "tickets"}
                </strong>
              </div>
              <div>
                <small>Total</small>
                <strong>{money(b.total)}</strong>
              </div>
              <div>
                <small>Booking reference</small>
                <code>{b.id}</code>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
