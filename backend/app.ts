import { db, Problem } from "./core.js";
export { db };
import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";

import { z } from "zod";
import helmet from "helmet";

export const app = express();
import { auth, authenticate } from "./auth.js";
app.use(helmet(), express.json({ limit: "16kb" }));
app.use("/api", (_, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    res.status(503).json({ error: "Catalog preview only" });
    return;
  }
  next();
});
app.use("/api/auth", auth);
import { events, discover } from "./events.js";
app.get("/api/preview", discover);
import { bookings } from "./bookings.js";
app.use("/api", authenticate, bookings);
app.use("/api/events", events);
app.get("/api/me", (_, res) => {
  res.json({ ...res.locals.user, expiresAt: res.locals.session.expiresAt });
});
const errors: ErrorRequestHandler = (e, req, res, next) => {
  if (e instanceof z.ZodError) {
    const i = e.issues[0];
    res.status(400).json({ error: i.path.join(".") + " " + i.message });
    return;
  }
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002")
      e = new Problem(
        409,
        req.path.includes("auth")
          ? "Email already registered"
          : "Event code already exists",
      );
    else if (e.code === "P2025") e = new Problem(404, "Record not found");
    else if (e.code === "P2003")
      e = new Problem(409, "Events with booking history cannot be deleted");
  }
  if (e instanceof Problem) res.status(e.status).json({ error: e.message });
  else if (e.status === 400 || e.status === 413)
    res.status(e.status).json({ error: "Invalid request body" });
  else {
    console.error(e);
    res.status(500).json({ error: "Unexpected server error" });
  }
};
app.use(errors);
