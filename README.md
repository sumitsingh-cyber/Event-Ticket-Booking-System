# Gatherly

[Live landing page](https://gatherly-bengaluru.vercel.app/) · [CI runs](https://github.com/sumitsingh-cyber/Event-Ticket-Booking-System/actions)

Discover Bengaluru events, reserve tickets and manage a general-admission inventory. This is a full-stack assessment project. A booking confirms a reservation in PostgreSQL. It does not collect payment.

![Desktop event discovery](docs/discover.jpg)

[Create an account](docs/signup.jpg) · [Mobile discovery](docs/mobile.jpg) · [Customer wallet](docs/wallet.jpg) · [Admin dashboard](docs/admin.jpg) · [Test report](docs/report.md) · [Reference research and plan](docs/plan.md)

## Local setup

Use Node 22, npm 10 and a non-root account. The Windows development environment used Node 22.11.0. From the repository root run the following in PowerShell. On macOS or Linux replace Copy-Item with cp.

~~~sh
npm ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
~~~

Place the random value in JWT_SECRET. Generate a separate password for ADMIN_PASSWORD (12–72 bytes) and set ADMIN_EMAIL in .env. Keep this file private. The two example database URLs use local-only development credentials. If changing them, do so before the cluster is created.

1. In terminal A run `npm run db`. This launches a real disk-backed PostgreSQL 18 process on 127.0.0.1 port 55438, with its cluster in .pgdata. Wait for the ready message. Keep this terminal open. If you already run PostgreSQL, create two empty databases yourself and replace the URLs instead. The test database name must end in _test.
2. In terminal B run the commands below. The build type-checks TypeScript and bundles React with Tailwind. Express serves the built frontend and the API on one origin.

~~~sh
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run build
npm start
~~~

Upgrading from Passline? Keep the existing database URLs and local folder. The second migration adds optional names to existing profiles and a session table. Prior JWTs require a new login. New registrations must include a name and both password fields. Only the password hash is stored.

Open [Gatherly](http://127.0.0.1:4000). Register a customer or sign in with the admin email and password from the first seed. The avatar menu signs out. Re-running the seed preserves existing passwords and dates. It refuses to promote a registered customer. Rebuild after frontend edits and restart for API edits. Stop the app and database with Ctrl+C in their terminals.

## How to try it

- Use the featured carousel or search by venue, event name, category or code. Combine category chips with dates and prices. Hearts save event IDs in this browser, shared across sign-ins on the device.
- Choose Book, select a whole quantity, review the total and confirm. Refresh and open My bookings to view the recorded unit price, total and status. Cancel before the start to release all tickets in that booking.
- As admin, open Manage to create, edit, replenish or delete an event. Choose from ten bundled images. Events with booking history remain available for audit and cannot be deleted. Inventory has a separate additive operation to avoid overwriting concurrent sales.

## Architecture

React 19, TypeScript and Tailwind form a Vite SPA in web/. The client stores a two-hour bearer JWT in sessionStorage. This allows per-tab sign-in and exposes the token to scripts on the origin. Use HTTPS, a trusted origin and a fresh secret for hosting. The API verifies the signature, issuer, expiry, subject and session ID. Logout deletes the session row and discards the local token. Tokens from other logins still work. Expired sessions are pruned on sign-in. The server looks up current privileges on every protected request. Registration always creates a customer. Passwords are bcrypt hashes. Express applies Helmet, JSON size limits and in-process authentication rate limits.

The Express 5 application in backend/app.ts wires authentication and JSON errors. backend/auth.ts handles registration, login, verification and logout. catalog.ts builds validated filters. events.ts handles admin changes. bookings.ts holds transaction boundaries. core.ts owns the Prisma client and lock helpers. The PostgreSQL migration includes uniqueness, foreign keys and check constraints. Use migrations rather than db push to preserve these checks.

**Concurrency.** A transaction locks one event row using a parameterized FOR UPDATE before checking time, inventory and the optional quoted price. Other writers on that event wait. A reservation decrements seats and inserts a booking with decimal unit and total prices in one transaction. Cancellation verifies ownership and makes a conditional CONFIRMED to CANCELLED transition under the same event lock. Only the transaction that changed the status increments seats. Replenishment accounts for outstanding tickets when enforcing the one-billion capacity limit. Different events can be reserved independently. The browser clock only affects display. The API clock decides the cutoff after lock acquisition.

## REST contract

All paths below are relative to /api. Send JSON. Supply `Authorization: Bearer <token>` except for auth and preview. Roles are CUSTOMER and ADMIN.

| Method and path | Access | Input or result |
|---|---|---|
| POST /auth/register | Public | fullName, email, password (8 characters minimum, 72 bytes maximum), confirmPassword. Returns profile, role, expiresAt and JWT |
| POST /auth/login | Public | email and password. Returns the same signed-in response |
| POST /auth/logout | Signed in | Invalidates this session. Returns 204 |
| GET /me | Signed in | Current identity |
| GET /preview | Public | Read-only upcoming catalog for discovery |
| GET /events, /events/search | Signed in | Upcoming, earliest first. Optional q, name, venue, category, from, to, minPrice, maxPrice |
| GET /events/manage | Admin | All events including past |
| POST /events | Admin | Create using the example below |
| PUT /events/:id | Admin | One or more editable fields, excluding seats |
| DELETE /events/:id | Admin | 204 on success |
| POST /events/:id/add-seats | Admin | {"seats":50} |
| POST /events/:id/book | Signed in | {"tickets":2,"expectedPrice":"450"} with optional price guard |
| GET /bookings/me | Signed in | Own bookings with event details, newest first |
| POST /bookings/:id/cancel | Owner | Returns the cancelled booking |

~~~json
{"code":"LIVE-42","name":"Studio Sessions","venue":"Indiranagar","category":"Music","startsAt":"2030-10-10T19:30:00+05:30","price":450,"seats":60,"art":1}
~~~

Use ISO timestamps with offsets. The UI displays browser-local time. Date and price bounds are inclusive. Prices are INR with up to two decimal places and serialize as decimal strings. Codes normalize to uppercase and allow letters, numbers, hyphens and underscores up to 32 characters. Artwork indices run from 0 to 9. The server returns an error string with 400 for invalid input, 401 for authentication, 403 for access, 404 for missing records and 409 for conflicts.

## Testing and release

**Use a disposable TEST_DATABASE_URL. Both suites clear its tables.** Never point this at a database with data you need. Run sequentially with PostgreSQL running. The API tests deploy migrations. Browser tests use port 4196 and the current dist folder. On Windows install Chrome. On other platforms run `npx playwright install --with-deps chromium`.

~~~sh
npm run build
npm test
npm run e2e
npm audit
~~~

The API tests use Node's test runner and Supertest against PostgreSQL. A deliberately rejected insert produces an expected server log while checking rollback. Playwright exercises the production bundle and regenerates screenshots in docs/. The lockfile uses the WebAssembly Rollup distribution for Windows compatibility. Overrides pin patched dependency families used by Prisma configuration.

For Docker Compose, set POSTGRES_PASSWORD to a separate random alphanumeric value in .env alongside the JWT and admin settings. Run `docker compose up --build -d`, wait for migrations, then `docker compose exec app npm run seed`. Open port 4000. Stop with `docker compose down`. The database uses a persistent named volume. The GitHub Actions workflow runs verification on PRs, main and version tags. A successful v-prefixed tag build publishes the tested image to GHCR by commit SHA when package write permissions are available. The Vercel integration deploys independently of container delivery.

## Vercel deployment

The main branch is linked to the gatherly-events Vercel project. The site builds with Vite. Requests under /api are rewritten to api/index.ts, which exports the same Express application used locally. The previously deployed landing page shows a sample catalog while PostgreSQL is pending. New production builds require a database URL and a signing key. A failed build leaves the previous deployment in place. In that state, sign-in and booking are disabled, and the API responds with HTTP 503. Use the local setup above to exercise the complete application.

For full production service, connect an empty managed PostgreSQL database to Production and set DATABASE_URL. Use DATABASE_URL_UNPOOLED for migrations if the provider supplies it. Set a fresh JWT_SECRET of at least 32 characters. To bootstrap the example catalog and first administrator, set SEED_DEMO=true, ADMIN_EMAIL and ADMIN_PASSWORD in the hosting dashboard. Deploy from main. The production build generates Prisma Client, checks types, builds assets, runs migrations and optionally seeds. Disable SEED_DEMO after the first successful seed so deleted demo events stay deleted. Never use the local database URL or local development passwords on Vercel.

Preview environments without DATABASE_URL use the sample catalog. Keep production secrets scoped to Production. After connecting a database and rebuilding, check that /api/preview returns the catalog and /api/events requires authentication, then test registration, purchase and cancellation.

## My AI Usage

This submission was developed with substantial OpenAI Codex assistance. The requester supplied the requirements, preferred stack, references and TDD constraints. Codex researched public documentation, designed the schema, wrote the tests and implementation, ran commands, inspected browser screenshots and prepared these docs. OpenAI image generation produced the concert and event art. No reference repository source was imported. Every commit carries a Codex co-author trailer. Git used a project-local contributor identity because no personal Git author was configured.

The strongest benefit was quick feedback across the API, database and UI. The first implementation exposed a PostgreSQL deletion error, accepted an old checkout quote and counted only unsold seats when enforcing the inventory limit. Explicit regression tests made these issues visible. A browser test also needed a more precise locator because a button and title shared a label. These examples show why generated code and tests both need review. The tests cover selected scenarios, not every possible interleaving or deployment environment.

The prompts/ directory holds the conversation records and supplied attachment with personal data redacted. See the test report for the actual verification scope. Review the conversation, code and trade-offs before submitting or discussing this project.
