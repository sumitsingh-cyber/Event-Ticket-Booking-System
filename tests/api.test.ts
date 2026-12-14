import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app, db } from "../backend/app.js";

const http = request(app);
import jwt from "jsonwebtoken";
const credentials = {
  fullName: "Anaya Singh",
  confirmPassword: "test-buyer-password",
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
const book = (tickets: unknown, eventId = id) =>
  http
    .post("/api/events/" + eventId + "/book")
    .set(auth(token))
    .send({ tickets });
const remaining = async () =>
  (await db.event.findUniqueOrThrow({ where: { id } })).seats;
const mine = (who = token) => http.get("/api/bookings/me").set(auth(who));
let bookingId: string;
const cancel = (who = token) =>
  http.post("/api/bookings/" + bookingId + "/cancel").set(auth(who));
test("invalid quantities, past and missing events never debit inventory", async () => {
  for (const t of [0, -1, 1.2, "2", null, undefined])
    await book(t).expect(400, /tickets/);
  await book(6).expect(409, /seats/);
  await book(1, "missing").expect(404);
  const past = await db.event.findUniqueOrThrow({ where: { code: "OLD" } });
  await book(1, past.id).expect(409, /started/);
  assert.equal(await remaining(), 5);
  assert.equal(await db.booking.count(), 0);
});
test("only two of eight concurrent pairs fit into five seats", async () => {
  const responses = await Promise.all(Array.from({ length: 8 }, () => book(2)));
  assert.equal(responses.filter((r) => r.status === 201).length, 2);
  assert.equal(responses.filter((r) => r.status === 409).length, 6);
  assert.equal(await remaining(), 1);
});
test("history is private, timestamped and retains original price after edits", async () => {
  await http
    .put("/api/events/" + id)
    .set(auth())
    .send({ price: 20 })
    .expect(200);
  const bookings = (await mine().expect(200)).body;
  assert.equal(bookings.length, 2);
  const b = bookings[0];
  bookingId = b.id;
  assert.equal(b.status, "CONFIRMED");
  assert.equal(b.unitPrice, "10.45");
  assert.equal(b.total, "20.9");
  assert.equal(b.tickets, 2);
  assert.ok(Date.parse(b.bookedAt));
  assert.equal(b.event.price, "20");
  assert.deepEqual((await mine(admin)).body, []);
  await http
    .delete("/api/events/" + id)
    .set(auth())
    .expect(409);
});
test("even an admin cannot cancel for someone else", async () => {
  await cancel(admin).expect(403);
  assert.equal(await remaining(), 1);
});
test("concurrent cancellation restores seats exactly once", async () => {
  const results = await Promise.all([cancel(), cancel()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await remaining(), 3);
  assert.equal(
    (await mine()).body.find((b: any) => b.id === bookingId).status,
    "CANCELLED",
  );
  await cancel().expect(409);
});
test("sold out and past cancellation preserve the confirmed record", async () => {
  bookingId = (await book(3).expect(201)).body.id;
  await book(1).expect(409);
  await db.event.update({ where: { id }, data: { startsAt: new Date(0) } });
  await cancel().expect(409, /started/);
  assert.equal(await remaining(), 0);
  assert.equal(
    (await db.booking.findUniqueOrThrow({ where: { id: bookingId } })).status,
    "CONFIRMED",
  );
});
test("an outdated quote cannot silently buy at a higher price", async () => {
  const item = await db.event.create({ data: { ...event, code: "QUOTE" } });
  await http
    .post("/api/events/" + item.id + "/book")
    .set(auth(token))
    .send({ tickets: 1, expectedPrice: "8.99" })
    .expect(409, /price/);
  assert.equal(
    (await db.event.findUniqueOrThrow({ where: { id: item.id } })).seats,
    3,
  );
});
test("capacity limit includes sold tickets so cancellation cannot overflow stock", async () => {
  const item = await db.event.create({
    data: { ...event, seats: 1000000000, code: "MAX" },
  });
  await book(1, item.id).expect(201);
  await http
    .post("/api/events/" + item.id + "/add-seats")
    .set(auth())
    .send({ seats: 1 })
    .expect(409);
});
test("a storage rejection rolls back the seat decrement", async () => {
  const item = await db.event.create({ data: { ...event, code: "ROLLBACK" } });
  await db.$executeRaw`ALTER TABLE "Booking" ADD CONSTRAINT test_failure CHECK ("tickets" <> 3) NOT VALID`;
  try {
    await book(3, item.id).expect(500);
    assert.equal(
      (await db.event.findUniqueOrThrow({ where: { id: item.id } })).seats,
      3,
    );
    assert.equal(await db.booking.count({ where: { eventId: item.id } }), 0);
  } finally {
    await db.$executeRaw`ALTER TABLE "Booking" DROP CONSTRAINT test_failure`;
  }
});

test("registration requires a name and matching confirmation", async () => {
  for (const input of [
    { fullName: "  " },
    { confirmPassword: "wrong" },
    { confirmPassword: undefined },
  ]) {
    await http
      .post("/api/auth/register")
      .send({ ...credentials, email: "new@example.org", ...input })
      .expect(400);
  }
  assert.equal(await db.user.count({ where: { email: "new@example.org" } }), 0);
});
test("JWT identifies the profile and rejects expiration and replay after logout", async () => {
  const { email, password } = credentials;
  const login = await http
    .post("/api/auth/login")
    .send({ email, password })
    .expect(200);
  const signed = login.body.token;
  const profile = await http.get("/api/me").set(auth(signed)).expect(200);
  assert.equal(profile.body.fullName, credentials.fullName);
  const payload = jwt.verify(signed, process.env.JWT_SECRET!, {
    issuer: "gatherly",
  }) as jwt.JwtPayload;
  assert.equal(payload.sub, profile.body.id);
  assert.ok(payload.jti);
  const expired = jwt.sign({ ...payload, exp: 1 }, process.env.JWT_SECRET!);
  await http.get("/api/me").set(auth(expired)).expect(401);
  await http.post("/api/auth/logout").set(auth(signed)).expect(204);
  await http.get("/api/me").set(auth(signed)).expect(401);
  await http.get("/api/me").set(auth(token)).expect(200);
});
test("the Vercel entry point serves the same catalog and protected endpoints", async () => {
  const { default: handler } = await import("../api/index.js");
  const server = request(handler);
  await server.get("/api/preview").expect(200);
  await server.get("/api/events").expect(401);
  await server.get("/api/me").set(auth(token)).expect(200);
});
test("catalog-only preview supports searches without accepting credentials", async () => {
  const { previewCatalog } = await import("../web/preview.js");
  assert.equal(previewCatalog(new URLSearchParams()).length, 10);
  assert.equal(
    previewCatalog(new URLSearchParams("category=Art&q=Wheel"))[0].name,
    "Pottery on the Wheel",
  );
  assert.equal(previewCatalog(new URLSearchParams("maxPrice=0")).length, 1);
  assert.equal(
    previewCatalog(new URLSearchParams("from=2099-01-01")).length,
    0,
  );
  process.env.VERCEL = "1";
  const old = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    await http.post("/api/auth/register").send({}).expect(503);
  } finally {
    delete process.env.VERCEL;
    process.env.DATABASE_URL = old;
  }
});
test("email login binds the JWT to Gatherly and keeps responses out of caches", async () => {
  const login = await http
    .post("/api/auth/login")
    .send({ email: " BUYER@EXAMPLE.ORG ", password: credentials.password })
    .expect(200);
  assert.match(login.headers["cache-control"] || "", /no-store/);
  const claims = jwt.verify(login.body.token, process.env.JWT_SECRET!, {
    issuer: "gatherly",
    audience: "gatherly-api",
  }) as jwt.JwtPayload;
  assert.equal(claims.exp! - claims.iat!, 7200);
  const me = await http.get("/api/me").set(auth(login.body.token)).expect(200);
  assert.match(me.headers["cache-control"] || "", /no-store/);
  assert.equal(me.body.email, credentials.email);
  const wrong = jwt.sign(
    { ...claims, aud: "another-service" },
    process.env.JWT_SECRET!,
  );
  await http.get("/api/me").set(auth(wrong)).expect(401);
});
test("a failed session insert cannot leave a half-registered email", async () => {
  const email = "rollback@example.org";
  await db.$executeRaw`ALTER TABLE "Session" ADD CONSTRAINT reject_new_session CHECK (false) NOT VALID`;
  try {
    await http
      .post("/api/auth/register")
      .send({ ...credentials, email })
      .expect(500);
    assert.equal(await db.user.count({ where: { email } }), 0);
  } finally {
    await db.$executeRaw`ALTER TABLE "Session" DROP CONSTRAINT reject_new_session`;
  }
});
test("concurrent retries reserve the last pair once and never revive a cancelled order", async () => {
  const item = await db.event.create({
    data: { ...event, code: "RETRY", seats: 2 },
  });
  const reserve = (tickets = 2) =>
    http
      .post("/api/events/" + item.id + "/book")
      .set(auth(token))
      .set("Idempotency-Key", "e950bcf3-07c7-4709-875b-677ba151e834")
      .send({ tickets });
  const responses = await Promise.all([reserve(), reserve(), reserve()]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 200, 201]);
  assert.equal(new Set(responses.map((r) => r.body.id)).size, 1);
  await reserve(1).expect(409, /different/);
  await http
    .post("/api/bookings/" + responses[0].body.id + "/cancel")
    .set(auth(token))
    .expect(200);
  assert.equal((await reserve().expect(200)).body.status, "CANCELLED");
  assert.equal(await db.booking.count({ where: { eventId: item.id } }), 1);
  assert.equal(
    (await db.event.findUniqueOrThrow({ where: { id: item.id } })).seats,
    2,
  );
});
test("admin occupancy excludes cancellations and totals preserve historical prices", async () => {
  const item = await db.event.create({
    data: { ...event, code: "STATS", seats: 6 },
  });
  const stats = async () =>
    (await http.get("/api/events/manage").set(auth()).expect(200)).body.find(
      (e: any) => e.id === item.id,
    );
  await http.get("/api/events/manage").set(auth(token)).expect(403);
  const b = await book(2, item.id).expect(201);
  await http
    .put("/api/events/" + item.id)
    .set(auth())
    .send({ price: 50 })
    .expect(200);
  await book(1, item.id).expect(201);
  assert.equal((await stats()).booked, 3);
  assert.equal((await stats()).value, "70.9");
  await http
    .post("/api/bookings/" + b.body.id + "/cancel")
    .set(auth(token))
    .expect(200);
  const summary = await stats();
  assert.equal(summary.booked, 1);
  assert.equal(summary.value, "50");
  assert.equal(summary.seats, 5);
  assert.equal(summary.bookings, undefined);
});
test("running the production seed again preserves intentional event removals", async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Test database only");
  const { execFileSync } = await import("node:child_process");
  const seed = () =>
    execFileSync(process.execPath, ["--import", "tsx", "prisma/seed.ts"], {
      env: {
        ...process.env,
        VERCEL_ENV: "production",
        ADMIN_EMAIL: "bootstrap@example.org",
        ADMIN_PASSWORD: "test-only-seed-password",
      },
    });
  await db.booking.deleteMany();
  await db.event.deleteMany();
  await db.user.deleteMany();
  seed();
  assert.equal(await db.event.count(), 10);
  await db.event.delete({ where: { code: "PL-1" } });
  seed();
  assert.equal(await db.event.count(), 9);
});
test("all nine assessment routes require a valid bearer token", async () => {
  for (const makeRequest of [
    () => http.post("/api/events"),
    () => http.get("/api/events"),
    () => http.get("/api/events/search"),
    () => http.put("/api/events/example"),
    () => http.delete("/api/events/example"),
    () => http.post("/api/events/example/book"),
    () => http.post("/api/events/example/add-seats"),
    () => http.get("/api/bookings/me"),
    () => http.post("/api/bookings/example/cancel"),
  ]) {
    await makeRequest().expect(401);
    await makeRequest().set("Authorization", "Bearer invalid").expect(401);
  }
});
