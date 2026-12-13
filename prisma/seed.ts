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
const items: [string, string, string, number, number, number][] = [
  ["Sunset Frequency", "Palace Grounds, Bengaluru", "Music", 1499, 160, 18],
  ["Indie After Hours", "Fandom, Koramangala", "Music", 799, 32, 20],
  ["Pottery on the Wheel", "Clay Station, HSR Layout", "Art", 1200, 8, 11],
  ["Beyond AI Summit", "BIEC, Bengaluru", "Tech", 999, 75, 10],
  ["Cubbon Park Run Club", "Cubbon Park, Bengaluru", "Sports", 0, 42, 6],
  ["The Punchline Room", "Just BLR, Brigade Road", "Comedy", 499, 16, 19],
  ["The Midnight Market", "Jayamahal Palace, Bengaluru", "Food", 299, 90, 17],
  [
    "Rhythms of India",
    "Chowdiah Memorial Hall, Bengaluru",
    "Theatre",
    850,
    32,
    18,
  ],
  ["Jazz by Candlelight", "Windmills, Whitefield", "Music", 1500, 0, 20],
  ["Sunrise Yoga", "Nandi Hills, Karnataka", "Wellness", 450, 20, 7],
];
for (const [
  art,
  [name, venue, category, price, seats, hour],
] of items.entries()) {
  const startsAt = new Date();
  startsAt.setUTCDate(startsAt.getUTCDate() + (art === 0 ? 10 : art * 2));
  startsAt.setUTCHours(hour - 6, 30, 0, 0);
  const code = "PL-" + art;
  await db.event.upsert({
    where: { code },
    update: {},
    create: { code, name, venue, category, price, seats, startsAt, art },
  });
}
await db.$disconnect();
