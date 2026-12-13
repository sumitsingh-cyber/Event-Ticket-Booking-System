import { sampleEvents } from "./samples.js";
import "dotenv/config";
import { db } from "../backend/core.js";
import bcrypt from "bcryptjs";
import { z } from "zod";
const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
const password = z.string().min(12).parse(process.env.ADMIN_PASSWORD);
if (Buffer.byteLength(password) > 72) throw Error("Password exceeds 72 bytes");
const account = await db.user.upsert({
  where: { email },
  update: {},
  create: {
    email,
    passwordHash: await bcrypt.hash(password, 11),
    role: "ADMIN",
  },
});
if (account.role !== "ADMIN") throw Error("Choose an unused admin email");

for (const data of sampleEvents())
  await db.event.upsert({
    where: { code: data.code },
    update: {},
    create: data,
  });
await db.$disconnect();
