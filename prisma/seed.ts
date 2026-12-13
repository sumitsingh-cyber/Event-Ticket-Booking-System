import { sampleEvents } from "./samples.js";
import "dotenv/config";
import { db } from "../backend/core.js";
import bcrypt from "bcryptjs";
import { z } from "zod";
const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
const password = z.string().min(12).parse(process.env.ADMIN_PASSWORD);
if (Buffer.byteLength(password) > 72) throw Error("Password exceeds 72 bytes");

const passwordHash = await bcrypt.hash(password, 11);
await db.$transaction(
  async (tx) => {
    const existing = await tx.user.findUnique({ where: { email } });
    if (existing && existing.role !== "ADMIN")
      throw Error("Choose an unused admin email");
    if (process.env.VERCEL_ENV === "production" && existing) return;
    if (!existing)
      await tx.user.create({ data: { email, passwordHash, role: "ADMIN" } });
    await tx.event.createMany({ data: sampleEvents(), skipDuplicates: true });
  },
  { timeout: 15000 },
);
await db.$disconnect();
