# Verification report · 13 December 2026

The Gatherly update with the landing page and Vercel entry point was tested on Windows using Node 22.11.0, Prisma 6.19.3 and PostgreSQL 18.7. The API and browser runs used passline_test. The app used passline. The following results apply to that local environment.

| Check | Result |
|---|---|
| Prisma generation and account migration | Passed |
| TypeScript and Vite production build | Passed. Vite ignored two Lucide "use client" directives |
| Node test runner and Supertest | 22 passed, 0 failed, 0 skipped |
| Playwright with Chrome | 6 passed |
| npm audit | 0 reported vulnerabilities |
| Gatherly local homepage and public catalog | HTTP 200 and 10 seeded events |

The API suite took 3058.3952 ms and the Chrome suite took 19.9 s in the update run. See [API output](api-results.txt) and [browser output](ui-results.txt). The database exception logged by the rollback API case is intentional. It checks that a failed insert leaves the full inventory available.

Three deployment tests check missing production settings and isolation of preview builds. The production migration and seed script also ran against the local test database with both migrations already applied.

The account tests cover name validation, password confirmation, password visibility, sign-up, login, refresh, expired tokens, logout and isolation between sessions.

The checkout race submitted eight concurrent requests for two tickets against five seats. Two succeeded and six conflicted. The double-cancel test required exactly one success and one conflict. These are local concurrency checks, not a load benchmark.

Coverage percentage was not measured. This local run excludes Docker, hosted CI, GHCR and the live site. No payment processor or email service is included.

## Hosted checks

The Vercel production deployment of 2f0d2a8 served the landing page with HTTP 200. A Chrome smoke test on the public domain checked ten sample events, carousel navigation, mobile search, hidden login and disabled booking. Without the production database the API returned HTTP 503 with the catalog preview message. Public sign-in and booking were not verified. The local API tests use PostgreSQL.

[GitHub Actions](https://github.com/sumitsingh-cyber/Event-Ticket-Booking-System/actions/runs/49115093155) passed for 2f0d2a8, including the Docker build.
