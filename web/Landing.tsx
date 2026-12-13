import React from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Star,
} from "lucide-react";
import { date, closed, type Show } from "./client";
import "./landing.css";
export function Landing({
  featured,
  slide,
  turn,
  book,
}: {
  featured: Show[];
  slide: number;
  turn: (n: number) => void;
  book: (e: Show) => void;
}) {
  const index = slide % featured.length;
  const event = featured[index];
  const move = (n: number) =>
    turn((index + n + featured.length) % featured.length);
  return (
    <section className="landing">
      <div className="intro">
        <span className="city">
          <MapPin />
          Bengaluru, India
        </span>
        <h1>
          Find your next
          <br />
          <em>favorite event.</em>
        </h1>
        <p>
          From live gigs to pottery workshops, discover what’s happening in
          Bengaluru and book your spot.
        </p>
        <button
          className="primary"
          onClick={() =>
            document
              .getElementById("discover")
              ?.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              })
          }
        >
          Explore events <ArrowDown />
        </button>
      </div>
      {event && (
        <div className="showcase">
          <div className="deck">
            {[2, 1].map(
              (offset) =>
                featured.length > offset && (
                  <img
                    alt=""
                    key={offset}
                    className={"behind back" + offset}
                    src={
                      "/" +
                      featured[(index + offset) % featured.length].art +
                      ".webp"
                    }
                  />
                ),
            )}
            <button
              aria-label={"View " + event.name}
              disabled={!!closed(event)}
              className="spotlight"
              onClick={() => book(event)}
            >
              <img alt="" src={"/" + event.art + ".webp"} />
              <span className="flag">
                <Star fill="currentColor" />
                Featured
              </span>
              <span className="caption">
                <strong>{event.name}</strong>
                <span>{date(event.startsAt)}</span>
              </span>
              <span className="jump">
                <ArrowUpRight />
              </span>
            </button>
            <svg className="flare" viewBox="0 0 88 88" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <path
                  key={i}
                  transform={"rotate(" + i * 30 + " 44 44)"}
                  stroke="currentColor"
                  strokeWidth="10"
                  d="M44 3V85"
                />
              ))}
            </svg>
          </div>
          {featured.length > 1 && (
            <div className="pager">
              <button aria-label="Previous event" onClick={() => move(-1)}>
                <ChevronLeft />
              </button>
              {featured.map((e, i) => (
                <button
                  key={e.id}
                  className={"mark " + (index === i ? "current" : "")}
                  aria-label={"Show " + e.name}
                  onClick={() => turn(i)}
                />
              ))}
              <button aria-label="Next event" onClick={() => move(1)}>
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
