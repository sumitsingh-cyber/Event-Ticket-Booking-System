import type { Prisma } from "@prisma/client";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db, Problem } from "./core.js";
import { rateLimit } from "express-rate-limit";
import "dotenv/config";
const key = z.string().min(32).parse(process.env.JWT_SECRET);
const issuer = "gatherly";
const audience = "gatherly-api";
const identity = { id: true, fullName: true, email: true, role: true } as const;
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72, "Password exceeds 72 bytes"),
});
const registration = credentials
  .extend({
    fullName: z.string().trim().min(1).max(100),
    confirmPassword: z.string(),
  })
  .refine((input) => input.password === input.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

async function issue(userId: string, client: Prisma.TransactionClient = db) {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + 7200;
  await client.session.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  const session = await client.session.create({
    data: { userId, expiresAt: new Date(exp * 1000) },
    select: { id: true, user: { select: identity }, expiresAt: true },
  });
  const token = jwt.sign({ iat: now, exp }, key, {
    issuer,
    audience,
    subject: userId,
    jwtid: session.id,
    algorithm: "HS256",
  });
  return { ...session.user, expiresAt: session.expiresAt, token };
}
export const auth = Router();
const limit = rateLimit({
  windowMs: 60000,
  limit: 30,
  message: { error: "Try again in a minute" },
});
auth.post("/register", limit, async (req, res) => {
  const { email, password, fullName } = registration.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 11);
  const session = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, fullName, passwordHash },
    });
    return issue(user.id, tx);
  });
  res.status(201).json(session);
});
auth.post("/login", limit, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new Problem(401, "Incorrect email or password");
  res.json(await issue(user.id));
});
export const authenticate: RequestHandler = async (req, res, next) => {
  let claims: jwt.JwtPayload;
  try {
    const header = req.get("authorization");
    if (!header?.startsWith("Bearer ")) throw Error();
    const result = jwt.verify(header.slice(7), key, {
      algorithms: ["HS256"],
      issuer,
      audience,
    });
    if (typeof result === "string" || !result.sub || !result.jti || !result.exp)
      throw Error();
    claims = result;
  } catch {
    throw new Problem(401, "Sign in to continue");
  }
  const session = await db.session.findUnique({
    where: {
      id: claims.jti,
      userId: claims.sub,
      expiresAt: { gt: new Date() },
    },
    select: { id: true, user: { select: identity }, expiresAt: true },
  });
  if (!session) throw new Problem(401, "Session expired");
  res.locals.user = session.user;
  res.locals.session = session;
  next();
};
auth.post("/logout", authenticate, async (_, res) => {
  await db.session.deleteMany({ where: { id: res.locals.session.id } });
  res.sendStatus(204);
});
