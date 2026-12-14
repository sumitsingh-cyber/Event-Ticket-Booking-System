import type { Booking } from "./client";

function calendarText(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\n|\r/g, "\\n");
}
const timestamp = (iso: string) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
// Fold by UTF-8 bytes, without splitting multi-byte characters.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0,
    out = "";
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    out += char;
    bytes += size;
  }
  return out;
}
export function calendarLink(b: Booking) {
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gatherly//Reservations//EN",
    "BEGIN:VEVENT",
    "UID:" + b.id + "@gatherly-bengaluru.vercel.app",
    "DTSTAMP:" + timestamp(b.bookedAt),
    "DTSTART:" + timestamp(b.event.startsAt),
    "SUMMARY:" + calendarText(b.event.name),
    "LOCATION:" + calendarText(b.event.venue),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(text);
}
