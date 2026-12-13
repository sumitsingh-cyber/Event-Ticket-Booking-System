# Verification report · 13 December 2026

The Gatherly update at 66477fe was tested on Windows using Node 22.11.0, Prisma 6.19.3 and PostgreSQL 18.7. The API and browser runs used passline_test. The app used passline. The following results apply to that local environment.

| Check | Result |
|---|---|
| Prisma generation and account migration | Passed |
| TypeScript and Vite production build | Passed. Vite ignored two Lucide "use client" directives |
| Node test runner and Supertest | 17 passed, 0 failed, 0 skipped |
| Playwright with Chrome | 5 passed |
| npm audit | 0 reported vulnerabilities |
| Gatherly local homepage and public catalog | HTTP 200 and 10 seeded events |

The API suite took 2157.7816 ms and the Chrome suite took 9.3 s in the update run. See [API output](api-results.txt) and [browser output](ui-results.txt). The database exception logged by the rollback API case is intentional. It checks that a failed insert leaves the full inventory available.

The account tests cover name validation, password confirmation, password visibility, sign-up, login, refresh, expired tokens, logout and isolation between sessions.

The checkout race submitted eight concurrent requests for two tickets against five seats. Two succeeded and six conflicted. The double-cancel test required exactly one success and one conflict. These are local concurrency checks, not a load benchmark.

Coverage percentage was not measured. Docker, GitHub Actions, GHCR delivery and live hosting were not run. No payment processor or email service is included.
