export type Show = {
  id: string;
  name: string;
  venue: string;
  category: string;
  code: string;
  art: number;
  startsAt: string;
  price: string;
  seats: number;
};
export type Booking = {
  id: string;
  event: Show;
  status: string;
  tickets: number;
  total: string;
  unitPrice: string;
  bookedAt: string;
};
export type Session = {
  fullName: string | null;
  expiresAt: string;
  email: string;
  role: string;
  token: string;
};
export type Panel =
  | "Log in"
  | "Sign up"
  | "Book"
  | "Cancel"
  | "Add seats"
  | "Edit"
  | "New event"
  | "Delete"
  | "Filters"
  | "Account"
  | "Event details";
export const money = (v: string | number) =>
  Number(v)
    ? "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })
    : "Free";
export const date = (s: string) =>
  new Date(s).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const local = (s: string) => {
  const d = new Date(s);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export const hasStarted = (e: Show) => Date.parse(e.startsAt) <= Date.now();
export const closed = (e: Show) =>
  hasStarted(e) ? "Started" : e.seats === 0 ? "Sold out" : "";
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  requestKey?: string,
): Promise<T> {
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      ...(requestKey ? { "Idempotency-Key": requestKey } : {}),
      "Content-Type": "application/json",
      Authorization: "Bearer " + (sessionStorage.token || ""),
    },
    body: JSON.stringify(body),
  });
  const data = r.status === 204 ? null : await r.json();
  if (!r.ok) {
    if (r.status === 401 && sessionStorage.token) {
      sessionStorage.removeItem("token");
      sessionStorage.expired = "1";
      location.reload();
    }
    throw Error(data.error || "Request failed");
  }
  return data;
}
