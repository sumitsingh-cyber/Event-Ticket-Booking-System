import React from "react";
import { type Show, type Panel, local } from "./client";
export function EventFields({
  panel,
  selected,
}: {
  panel: Panel;
  selected?: Show;
}) {
  return (
    <>
      {(panel === "Edit" || panel === "New event") && (
        <>
          {(
            ["name", "code", "venue", "category", "startsAt", "price"] as const
          ).map((k, i) => (
            <label key={k}>
              {["Name", "Code", "Venue", "Category", "Starts", "Price (₹)"][i]}
              <input
                name={k}
                required
                defaultValue={
                  selected && k === "startsAt"
                    ? local(selected.startsAt)
                    : selected?.[k]
                }
                type={i === 4 ? "datetime-local" : i === 5 ? "number" : "text"}
                min={i === 5 ? 0 : undefined}
                step={i === 5 ? 0.01 : undefined}
              />
            </label>
          ))}
          <label>
            Artwork
            <select name="art" defaultValue={selected?.art}>
              {[
                "Festival",
                "Guitar",
                "Pottery",
                "Conference",
                "Running",
                "Comedy",
                "Market",
                "Dance",
                "Jazz",
                "Yoga",
              ].map((a, i) => (
                <option key={i} value={i}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {(panel === "New event" || panel === "Add seats") && (
        <label>
          Seats
          <input
            name="seats"
            required
            type="number"
            min={panel === "New event" ? 0 : 1}
          />
        </label>
      )}
    </>
  );
}
