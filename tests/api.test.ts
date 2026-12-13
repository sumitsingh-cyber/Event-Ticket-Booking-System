import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app, db } from "../api/app";

const http = request(app);
const credentials = {
  email: "buyer@example.org",
  password: "test-buyer-password",
};
let token: string;
before(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Use a dedicated _test database");
  await db.booking.deleteMany();
  await db.event.deleteMany();
  await db.user.deleteMany();
});
after(async () => {
  await db.$disconnect();
});
test("registration rejects malformed inputs and stores a hash without granting requested privileges", async () => {
  await http
    .post("/api/auth/register")
    .send({ ...credentials, password: "a" })
    .expect(400);
  const { body } = await http
    .post("/api/auth/register")
    .send({ ...credentials, role: "ADMIN" })
    .expect(201);
  assert.equal(body.role, "CUSTOMER");
  assert.ok(body.token);
  assert.equal(body.passwordHash, undefined);
  const saved = await db.user.findFirstOrThrow();
  assert.notEqual(saved.passwordHash, credentials.password);
  await http
    .post("/api/auth/register")
    .send({ ...credentials, email: "BUYER@example.org" })
    .expect(409);
});
test("login denies bad passwords and issues a verifiable session", async () => {
  await http
    .post("/api/auth/login")
    .send({ ...credentials, password: "incorrect" })
    .expect(401);
  token = (await http.post("/api/auth/login").send(credentials).expect(200))
    .body.token;
  await http.get("/api/me").expect(401);
  await http
    .get("/api/me")
    .auth(token + "abc", { type: "bearer" })
    .expect(401);
  const me = await http
    .get("/api/me")
    .auth(token, { type: "bearer" })
    .expect(200);
  assert.equal(me.body.email, credentials.email);
});
