import { PrismaClient } from "@prisma/client";
export const db = new PrismaClient();
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
import type { Prisma } from "@prisma/client";
// All inventory writers contend on the same event, including admin updates.
export async function lockEvent(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id=${id} FOR UPDATE`;
  return tx.event.findUniqueOrThrow({ where: { id } });
}
export async function lockUpcoming(tx: Prisma.TransactionClient, id: string) {
  const event = await lockEvent(tx, id);
  if (event.startsAt.getTime() <= Date.now())
    throw new Problem(409, "Event already started");
  return event;
}
