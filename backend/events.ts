import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { db, Problem, lockEvent } from "./core.js";
import { discover, fields } from "./catalog.js";
export { discover };
const admin: RequestHandler = (_, res, next) => {
  if (res.locals.user.role !== "ADMIN")
    throw new Problem(403, "Administrator access required");
  next();
};
export const events = Router();
events.get(["/", "/search"], discover);
events.get("/manage", admin, async (_, res) => {
  // Read seats and confirmed totals from a single snapshot during concurrent sales.
  const [shows, groups] = await db.$transaction(
    [
      db.event.findMany({ orderBy: { startsAt: "desc" } }),
      db.booking.groupBy({
        by: ["eventId"],
        orderBy: { eventId: "asc" },
        where: { status: "CONFIRMED" },
        _sum: { tickets: true, total: true },
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  const totals = new Map(groups.map((row) => [row.eventId, row._sum]));
  res.json(
    shows.map((e) => {
      const stats = totals.get(e.id);
      return {
        ...e,
        booked: stats?.tickets ?? 0,
        value: stats?.total?.toString() ?? "0",
      };
    }),
  );
});
events.post("/", admin, async (req, res) => {
  const data = fields
    .extend({ seats: z.int().min(0).max(1000000000) })
    .parse(req.body);
  res.status(201).json(await db.event.create({ data }));
});
events.put("/:id", admin, async (req, res) => {
  const data = fields
    .partial()
    .refine((o) => Object.keys(o).length > 0, "Provide event details")
    .parse(req.body);
  res.json(
    await db.event.update({ where: { id: String(req.params.id) }, data }),
  );
});
events.delete("/:id", admin, async (req, res) => {
  const id = String(req.params.id);
  await db.$transaction(async (tx) => {
    await lockEvent(tx, id);
    if (await tx.booking.findFirst({ where: { eventId: id } }))
      throw new Problem(409, "Events with booking history cannot be deleted");
    await tx.event.delete({ where: { id } });
  });
  res.sendStatus(204);
});
events.post("/:id/add-seats", admin, async (req, res) => {
  const { seats } = z
    .object({ seats: z.int().positive().max(1000000000) })
    .parse(req.body);

  const id = String(req.params.id);
  res.json(
    await db.$transaction(async (tx) => {
      const event = await lockEvent(tx, id);
      const sold = await tx.booking.aggregate({
        where: { eventId: id, status: "CONFIRMED" },
        _sum: { tickets: true },
      });
      if (event.seats + (sold._sum.tickets ?? 0) + seats > 1000000000)
        throw new Problem(409, "Event capacity exceeded");
      return tx.event.update({
        where: { id },
        data: { seats: { increment: seats } },
      });
    }),
  );
});
