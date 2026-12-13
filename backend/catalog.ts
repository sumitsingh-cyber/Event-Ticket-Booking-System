import { type RequestHandler } from "express";
import { z } from "zod";
import { db, Problem } from "./core.js";
const text = z.string().trim().min(1).max(120);
const date = z.iso.datetime({ offset: true }).transform((s) => new Date(s));
const price = z.number().min(0).max(9999999999).multipleOf(0.01);
export const fields = z.strictObject({
  code: text.toUpperCase().regex(/^[A-Z0-9_-]{1,32}$/),
  name: text,
  venue: text,
  category: text,
  price,
  startsAt: date,
  art: z.int().min(0).max(9).optional(),
});
const queryPrice = z.string().trim().min(1).pipe(z.coerce.number()).pipe(price);
const filters = z
  .object({
    q: text,
    name: text,
    venue: text,
    category: text,
    from: date,
    to: date,
    minPrice: queryPrice,
    maxPrice: queryPrice,
  })
  .partial();
const contains = (s?: string) =>
  s ? { contains: s, mode: "insensitive" as const } : undefined;
export const discover: RequestHandler = async (req, res) => {
  const { name, venue, category, q, from, to, minPrice, maxPrice } =
    filters.parse(req.query);
  if ((from && to && from > to) || (minPrice ?? 0) > (maxPrice ?? Infinity))
    throw new Problem(400, "Range is reversed");
  res.json(
    await db.event.findMany({
      where: {
        startsAt: { gt: new Date(), gte: from, lte: to },
        price: { gte: minPrice, lte: maxPrice },
        name: contains(name),
        venue: contains(venue),
        category: category
          ? { equals: category, mode: "insensitive" }
          : undefined,
        OR: q
          ? [
              { name: contains(q) },
              { venue: contains(q) },
              { category: contains(q) },
              { code: contains(q) },
            ]
          : undefined,
      },
      orderBy: { startsAt: "asc" },
    }),
  );
};
