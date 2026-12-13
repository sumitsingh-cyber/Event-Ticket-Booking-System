import { sampleEvents } from "../prisma/samples.js";
export function previewCatalog(filters: URLSearchParams) {
  const q = filters.get("q")?.toLowerCase() || "";
  const category = filters.get("category");
  return sampleEvents()
    .filter(
      (e) =>
        (!category || category === e.category) &&
        [e.name, e.venue, e.category, e.code].some((s) =>
          s.toLowerCase().includes(q),
        ) &&
        e.price >= Number(filters.get("minPrice") ?? 0) &&
        e.price <= Number(filters.get("maxPrice") ?? Infinity) &&
        (!filters.has("from") ||
          +e.startsAt >= Date.parse(filters.get("from")!)) &&
        (!filters.has("to") || +e.startsAt <= Date.parse(filters.get("to")!)),
    )
    .sort((a, b) => +a.startsAt - +b.startsAt)
    .map((e) => ({
      ...e,
      id: e.code,
      price: String(e.price),
      startsAt: e.startsAt.toISOString(),
    }));
}
