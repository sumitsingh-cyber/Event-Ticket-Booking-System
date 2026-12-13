import React from "react";
import {
  Star,
  CalendarDays,
  MapPin,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { type Show, date, money, closed } from "./client";
export function Featured({
  hero,
  featured,
  slide,
  turn,
  book,
}: {
  hero: Show;
  featured: Show[];
  slide: number;
  turn: (v: number) => void;
  book: (e: Show) => void;
}) {
  return (
    <>
      <section
        className="hero"
        style={{
          backgroundImage:
            "linear-gradient(90deg,rgba(16,5,29,.83),rgba(20,8,23,.35) 48%,transparent 82%),url(/" +
            hero.art +
            ".webp)",
        }}
      >
        <div className="tag">
          <Star fill="currentColor" /> Featured event
        </div>
        <h1>{hero.name}</h1>
        <div className="meta">
          <span>
            <CalendarDays />
            {date(hero.startsAt)}
          </span>
          <span>
            <MapPin />
            {hero.venue}
          </span>
        </div>
        <div className="flex gap-4 items-center">
          <button
            disabled={!!closed(hero)}
            className="light"
            onClick={() => book(hero)}
          >
            {closed(hero) || "Get tickets"}
            <ArrowUpRight />
          </button>
          <b>
            {Number(hero.price) ? "From " : ""}
            {money(hero.price)}
          </b>
        </div>
        <div className="arrows">
          <button
            aria-label="Previous event"
            onClick={() =>
              turn((slide + featured.length - 1) % featured.length)
            }
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next event"
            onClick={() => turn((slide + 1) % featured.length)}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="dots">
          {featured.map((e, i) => (
            <button
              key={e.id}
              aria-label={"Show " + e.name}
              onClick={() => turn(i)}
              className={e.id === hero.id ? "on" : ""}
            />
          ))}
        </div>
      </section>
    </>
  );
}
