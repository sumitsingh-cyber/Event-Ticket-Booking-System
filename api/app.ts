import { db, Problem } from "./core";
export { db };
import "dotenv/config";
import express, {
  type RequestHandler,
  type ErrorRequestHandler,
} from "express";
import { Prisma } from "@prisma/client";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

export const app = express();
const key = z.string().min(32).parse(process.env.JWT_SECRET);

app.use(helmet(), express.json({ limit: "16kb" }));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 60000,
    limit: 30,
    message: { error: "Try again in a minute" },
  }),
);
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72, "Password exceeds 72 bytes"),
});
for (const action of ["register", "login"]) {
  app.post("/api/auth/" + action, async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const register = action === "register";
    const user = register
      ? await db.user.create({
          data: { email, passwordHash: await bcrypt.hash(password, 11) },
        })
      : await db.user.findUnique({ where: { email } });
    if (
      !user ||
      (!register && !(await bcrypt.compare(password, user.passwordHash)))
    )
      throw new Problem(401, "Incorrect email or password");
    res.status(register ? 201 : 200).json({
      token: jwt.sign({}, key, {
        subject: user.id,
        expiresIn: "2h",
        issuer: "passline",
      }),
      email,
      role: user.role,
    });
  });
}
const authenticate: RequestHandler = async (req, res, next) => {
  let id: string;
  try {
    const header = req.get("authorization");
    if (!header?.startsWith("Bearer ")) throw Error();
    const payload = jwt.verify(header.slice(7), key, {
      algorithms: ["HS256"],
      issuer: "passline",
    });
    if (typeof payload === "string" || !payload.sub) throw Error();
    id = payload.sub;
  } catch {
    throw new Problem(401, "Sign in to continue");
  }
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, email: true, role: true },
  });
  if (!user) throw new Problem(401, "Session expired");
  res.locals.user = user;
  next();
};
import { events, discover } from "./events";
app.get("/api/preview", discover);
import { bookings } from "./bookings";
app.use("/api", authenticate, bookings);
app.use("/api/events", events);
app.get("/api/me", (_, res) => {
  res.json(res.locals.user);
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
