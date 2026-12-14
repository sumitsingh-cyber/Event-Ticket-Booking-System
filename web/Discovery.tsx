import React, { useState } from "react";
import {
  CalendarDays,
  LayoutGrid,
  List,
  MapPin,
  ArrowUpRight,
  Link2,
  Check,
  X,
  Navigation,
  Ticket,
} from "lucide-react";
import { closed, date, money, type Show } from "./client";
import "./Discovery.css";

export function ViewToggle({
  agenda,
  change,
}: {
  agenda: boolean;
  change: (value: boolean) => void;
}) {
  return (
    <div className="viewToggle" role="group" aria-label="Event layout">
      <button
        aria-label="Grid view"
        title="Grid view"
        aria-pressed={!agenda}
        onClick={() => change(false)}
      >
        <LayoutGrid />
      </button>
      <button
        aria-label="Agenda view"
        title="Agenda view"
        aria-pressed={agenda}
        onClick={() => change(true)}
      >
        <List />
      </button>
    </div>
  );
}
type Actions = {
  book: (event: Show) => void;
  favorite: (event: Show) => React.ReactNode;
};
const day = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});
function Reserve({ event, book }: { event: Show; book: Actions["book"] }) {
  const preview = import.meta.env.CATALOG_ONLY;
  return (
    <button
      className="book"
      disabled={preview || !!closed(event)}
      onClick={() => book(event)}
    >
      {closed(event) || (preview ? "Preview" : "Book")}
    </button>
  );
}

export function EventList({
  events,
  agenda,
  details,
  book,
  favorite,
}: Actions & {
  events: Show[];
  agenda: boolean;
  details: (event: Show) => void;
}) {
  const rows = agenda
    ? [...events].sort(
        (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
      )
    : events;
  return (
    <div
      className={
        agenda
          ? "agenda"
          : "grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {rows.map((e, i) => {
        const label = day.format(Date.parse(e.startsAt));
        return (
          <React.Fragment key={e.id}>
            {agenda &&
              (i === 0 ||
                label !== day.format(Date.parse(rows[i - 1].startsAt))) && (
                <h3 className="dayLabel">
                  <CalendarDays />
                  {label}
                </h3>
              )}
            <article className={agenda ? "slot" : "card"}>
              <div className="cover">
                <button
                  className="artwork"
                  aria-label={"Details for " + e.name}
                  onClick={() => details(e)}
                >
                  <img alt="" src={"/" + e.art + ".webp"} />
                  {!agenda && <span>{e.category}</span>}
                </button>
                {favorite(e)}
              </div>
              <div className="eventCopy">
                <small>
                  <time dateTime={e.startsAt}>
                    {agenda
                      ? time.format(Date.parse(e.startsAt))
                      : date(e.startsAt)}
                  </time>
                  {agenda && " · " + e.category}
                </small>
                <h3>
                  <button className="eventName" onClick={() => details(e)}>
                    {e.name}
                    <ArrowUpRight />
                  </button>
                </h3>
                <p>
                  <MapPin />
                  {e.venue}
                </p>
              </div>
              <div className="cost">
                <b>{money(e.price)}</b>
                <Reserve event={e} book={book} />
              </div>
            </article>
          </React.Fragment>
        );
      })}
    </div>
  );
}
export function EventDetails({
  event: e,
  close,
  book,
  favorite,
}: Actions & { event: Show; close: () => void }) {
  const [copied, setCopied] = useState<"idle" | "done" | "manual">("idle");
  const url = new URL("/", location.origin);
  url.searchParams.set("event", e.id);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied("done");
    } catch {
      setCopied("manual");
    }
  }
  return (
    <div className="eventSheet">
      <div className="detailArt">
        <img alt="" src={"/" + e.art + ".webp"} />
        <button className="dismiss" aria-label="Close" onClick={close}>
          <X />
        </button>
        {favorite(e)}
      </div>
      <div className="sheetBody">
        <small>
          {e.category} · {e.code}
        </small>
        <h2>{e.name}</h2>
        <div className="fact">
          <CalendarDays />
          <div>
            <strong>{day.format(Date.parse(e.startsAt))}</strong>
            <p>
              {time.format(Date.parse(e.startsAt))} ·{" "}
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </p>
          </div>
        </div>
        <div className="fact">
          <MapPin />
          <div>
            <strong>{e.venue}</strong>
            <a
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" +
                encodeURIComponent(e.venue + ", Bengaluru, India")
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Directions <Navigation />
            </a>
          </div>
        </div>
        <div className="fact">
          <Ticket />
          <div>
            <strong>
              {e.seats} {e.seats === 1 ? "seat" : "seats"} available
            </strong>
            <p>Cancel before the event starts</p>
          </div>
        </div>
        <div className="sheetFoot">
          <div>
            <b>{money(e.price)}</b>
            <p>Per ticket</p>
          </div>
          <button className="share" onClick={copy}>
            {copied === "done" ? (
              <>
                <Check />
                Link copied
              </>
            ) : (
              <>
                <Link2 />
                Copy link
              </>
            )}
          </button>
          <Reserve event={e} book={book} />
        </div>
        {copied === "manual" && (
          <label>
            Copy this event link
            <input
              readOnly
              onFocus={(ev) => ev.target.select()}
              value={url.href}
            />
          </label>
        )}
      </div>
    </div>
  );
}
