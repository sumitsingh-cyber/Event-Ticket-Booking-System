import { Router } from "express";
import { z } from "zod";
import { db, Problem, lockUpcoming } from "./core.js";
export const bookings = Router();
bookings.get("/bookings/me", async (_, res) => {
  res.json(
    await db.booking.findMany({
      where: { userId: res.locals.user.id },
      include: { event: true },
      orderBy: { bookedAt: "desc" },
    }),
  );
});
bookings.post("/events/:id/book", async (req, res) => {
  const { tickets, expectedPrice } = z
    .object({
      expectedPrice: z
        .string()
        .regex(/^\d{1,10}(\.\d{1,2})?$/)
        .optional(),
      tickets: z.int().min(1).max(2147483647),
    })
    .parse(req.body);
  const eventId = req.params.id;
  const userId: string = res.locals.user.id;
  const requestKey = z.uuid().optional().parse(req.get("Idempotency-Key"));
  const result = await db.$transaction(async (tx) => {
    const event = await lockUpcoming(tx, eventId);
    // Look up retries under the inventory lock, before testing remaining seats.
    if (requestKey) {
      const prior = await tx.booking.findUnique({
        where: { userId_eventId_requestKey: { userId, eventId, requestKey } },
      });
      if (prior) {
        if (
          prior.tickets !== tickets ||
          (expectedPrice !== undefined &&
            !prior.unitPrice.equals(expectedPrice))
        )
          throw new Problem(
            409,
            "This checkout key was already used for a different order",
          );
        return { booking: prior, replayed: true };
      }
    }
    if (expectedPrice !== undefined && !event.price.equals(expectedPrice))
      throw new Problem(409, "Ticket price changed. Please reopen checkout.");
    if (tickets > event.seats)
      throw new Problem(409, "Insufficient seats available");
    await tx.event.update({
      where: { id: eventId },
      data: { seats: { decrement: tickets } },
    });
    const booking = await tx.booking.create({
      data: {
        userId,
        requestKey,
        eventId,
        tickets,
        unitPrice: event.price,
        total: event.price.mul(tickets),
      },
    });
    return { booking, replayed: false };
  });
  res.status(result.replayed ? 200 : 201).json(result.booking);
});
bookings.post("/bookings/:id/cancel", async (req, res) => {
  const id = req.params.id;
  res.json(
    await db.$transaction(async (tx) => {
      const b = await tx.booking.findUniqueOrThrow({ where: { id } });
      if (b.userId !== res.locals.user.id)
        throw new Problem(403, "Only the buyer may cancel");
      const eventId = b.eventId;
      await lockUpcoming(tx, eventId);
      const change = await tx.booking.updateMany({
        where: { id, status: "CONFIRMED" },
        data: { status: "CANCELLED" },
      });
      if (!change.count) throw new Problem(409, "Already cancelled");
      await tx.event.update({
        where: { id: eventId },
        data: { seats: { increment: b.tickets } },
      });
      return tx.booking.findUniqueOrThrow({ where: { id } });
    }),
  );
});
