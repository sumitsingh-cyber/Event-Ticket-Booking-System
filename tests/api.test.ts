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
let admin: string, id: string;
const auth = (value = admin) => ({ Authorization: "Bearer " + value });
const event = {
  code: "SUN",
  name: "Sunrise Club",
  category: "Music",
  venue: "The Grove",
  startsAt: new Date(Date.now() + 86400000).toISOString(),
  price: 10.45,
  seats: 3,
};
test("all event paths require identity and writes require an admin", async () => {
  await http.get("/api/events").expect(401);
  await http.get("/api/events/search").expect(401);
  for (const req of [
    http.post("/api/events"),
    http.put("/api/events/a"),
    http.delete("/api/events/a"),
    http.post("/api/events/a/add-seats"),
  ])
    await req.set(auth(token)).expect(403);
  const email = "admin@example.org";
  admin = (
    await http.post("/api/auth/register").send({ ...credentials, email })
  ).body.token;
  await db.user.update({ where: { email }, data: { role: "ADMIN" } });
});
test("reject bad data and duplicate event codes including edits", async () => {
  const create = (data = {}) =>
    http
      .post("/api/events")
      .set(auth())
      .send({ ...event, ...data });
  for (const input of [
    { price: -1 },
    { seats: 1.1 },
    { startsAt: "bad" },
    { code: " " },
  ])
    await create(input).expect(400);
  id = (await create().expect(201)).body.id;
  await create({ code: " sun " }).expect(409, /Event code/);
  const other = (await create({ code: "MOON" }).expect(201)).body.id;
  await http
    .put("/api/events/" + other)
    .set(auth())
    .send({ code: "SUN" })
    .expect(409, /Event code/);
  await http
    .delete("/api/events/" + other)
    .set(auth())
    .expect(204);
  await create({ code: "OLD", startsAt: new Date(0).toISOString() }).expect(
    201,
  );
});
test("upcoming search intersects text, category, venue, time and price", async () => {
  const find = (q = {}) =>
    http.get("/api/events/search").set(auth(token)).query(q);
  assert.deepEqual(
    (await http.get("/api/events").set(auth(token)).expect(200)).body.map(
      (e: any) => e.id,
    ),
    [id],
  );
  assert.equal(
    (
      await find({
        name: "rise",
        venue: "gro",
        category: "music",
        minPrice: 10.45,
        maxPrice: 10.45,
        from: event.startsAt,
        to: event.startsAt,
      })
    ).body.length,
    1,
  );
  for (const q of [
    { venue: "else" },
    { name: "else" },
    { category: "sports" },
    { minPrice: 11 },
    { maxPrice: 10 },
    { to: new Date().toISOString() },
    { from: new Date(Date.now() + 172800000).toISOString() },
  ])
    assert.equal((await find(q)).body.length, 0);
  await find({ minPrice: 10, maxPrice: 1 }).expect(400);
});
test("seat additions are positive and additive and edits cannot overwrite stock", async () => {
  const add = (seats: number) =>
    http
      .post("/api/events/" + id + "/add-seats")
      .set(auth())
      .send({ seats });
  await add(-1).expect(400);
  await add(0.5).expect(400);
  await http
    .put("/api/events/" + id)
    .set(auth())
    .send({ seats: 10 })
    .expect(400);
  assert.equal((await add(2).expect(200)).body.seats, 5);
});
