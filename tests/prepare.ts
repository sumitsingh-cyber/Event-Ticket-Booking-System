import { db } from "../backend/core.js";
if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
  throw Error("Test database required");
await db.$transaction([
  db.booking.deleteMany(),
  db.event.deleteMany(),
  db.user.deleteMany(),
]);
await db.$disconnect();
