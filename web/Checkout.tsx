import React from "react";
import { Minus, Plus } from "lucide-react";
import { type Show, type Panel, date, money } from "./client";
export function Checkout({
  panel,
  current,
  count,
  qty,
}: {
  panel: Panel;
  current: Show;
  count: number;
  qty: (n: number) => void;
}) {
  return (
    <>
      {panel === "Book" && (
        <>
          <img
            className="rounded-xl w-full h-36 object-cover"
            src={"/" + current.art + ".webp"}
            alt=""
          />
          <h3>{current.name}</h3>
          <p>
            {date(current.startsAt)} · {current.venue}
          </p>
          <p>
            {current.seats} available · {money(current.price)} each
          </p>
          <div className="flex justify-between items-center">
            Tickets
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Fewer"
                onClick={() => qty(Math.max(1, count - 1))}
              >
                <Minus />
              </button>
              <input
                className="!w-20 text-center"
                aria-label="Tickets"
                type="number"
                min={1}
                max={current.seats}
                required
                value={count || ""}
                onChange={(e) => qty(+e.target.value)}
              />
              <button
                type="button"
                aria-label="More"
                onClick={() => qty(Math.min(current.seats, count + 1))}
              >
                <Plus />
              </button>
            </div>
          </div>
          <b>
            Total · {money((Math.round(+current.price * 100) * count) / 100)}
          </b>
        </>
      )}
    </>
  );
}
