# Verification report · 13 December 2026

A fresh Git archive of a1045f7 was installed with npm ci on Windows using Node 22.11.0, Prisma 6.19.3 and PostgreSQL 18.7. The API and browser runs used passline_test. The app used passline. The following results apply to that local environment.

| Check | Result |
|---|---|
| Clean install and Prisma generation | Passed |
| TypeScript and Vite production build | Passed. Vite ignored two Lucide "use client" directives |
| Node test runner and Supertest | 15 passed, 0 failed, 0 skipped |
| Playwright with Chrome | 4 passed |
| npm audit | 0 reported vulnerabilities at verification time |
| Local homepage and public catalog | HTTP 200 and 10 seeded events |

The API suite took 2047.6971 ms and the Chrome suite took 7.7 s in the clean run. See [API output](api-results.txt) and [browser output](ui-results.txt). The database exception logged by the last API case is intentional. It checks that a failed insert leaves the full inventory available.

The checkout race submitted eight concurrent requests for two tickets against five seats. Two succeeded and six conflicted. The double-cancel test required exactly one success and one conflict. These are local concurrency checks, not a load benchmark.

Coverage percentage was not measured. Docker, GitHub Actions, GHCR delivery and live hosting were not run. No payment processor or email service is included.
