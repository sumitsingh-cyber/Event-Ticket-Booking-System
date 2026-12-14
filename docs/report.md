# Verification report · 14 December 2026

The Gatherly update with the landing page and Vercel entry point was tested on Windows using Node 24.22.3, Prisma 6.19.3 and PostgreSQL 18.7. The API and browser runs used passline_test. The app used passline. The following results apply to that local environment.

| Check | Result |
|---|---|
| Prisma generation and account migration | Passed |
| TypeScript and Vite production build | Passed. Vite ignored two Lucide "use client" directives |
| Node test runner and Supertest | 29 passed, 0 failed, 0 skipped |
| Playwright with Chrome | 19 passed |
| npm audit | 0 reported in the previous audit on 13 December |
| Gatherly local homepage and public catalog | HTTP 200 and 10 seeded events |

The API suite took 5274.5701 ms and the Chrome suite took 39.2 s in the update run. See [API output](api-results.txt) and [browser output](ui-results.txt). The intentional database errors test rollback of seat decrements and registrations after failed inserts.

Four deployment tests check missing production settings and isolation of preview builds. The production migration and seed script also ran against the local test database in the earlier two-migration run.

The footer tests exercise discovery filters, account dialogs, saved events, cancellation help, the repository URL and navigation clearance at 375 pixels.

Chrome also checks event links, the directions URL, mobile agenda sorting, saved events, sold-out controls and missing links. The test inspects the map URL without requesting a route.

The updated suite covers simultaneous retries for the final seats, cancellation followed by replay, and admin totals after price changes. Chrome drops a committed response and retries, checks the downloaded calendar and emulates print media with two bookings. The print test stubs the system print dialog. No physical printer was used.

The account tests cover name validation, password confirmation, password visibility, sign-up, login, refresh, expired tokens, logout and isolation between sessions.

The checkout race submitted eight concurrent requests for two tickets against five seats. Two succeeded and six conflicted. The double-cancel test required exactly one success and one conflict. These are local concurrency checks, not a load benchmark.

Coverage percentage was not measured. This local run excludes Docker, hosted CI, GHCR and the live site. No payment processor or email service is included.

## Assessment checks

| Requirement | Evidence |
|---|---|
| JWT protection | The [API suite](../tests/api.test.ts) expects 401 for both missing and malformed JWTs on all nine named endpoints. The public /api/preview route is separate. |
| Event management | Admins create, edit and delete events and replenish seats. Customer writes return 403. Duplicate codes are rejected on both create and update. Events with booking records retain their history and return 409 on deletion. |
| Upcoming events and search | Past dates are excluded. Name, venue, category, time and price filters are checked separately and together. |
| Reservation and cancellation | Tests check ticket limits, price snapshots, concurrent requests, transaction rollback, private history, ownership, event start time and single seat restoration. |
| React and Tailwind SPA | [Chrome tests](../tests/ui.spec.ts) exercise registration, login, mobile discovery, filtering, quantity selection, wallet, cancellation and all four admin operations. |
| Time-sensitive dialogs | The browser clock advances while checkout and cancellation are open. Both confirmations become disabled. The server checks the cutoff independently after locking the event. |
| Co-authorship | The original 38 commits all had the OpenAI Codex trailer following two empty lines. The follow-up commits use the same convention. |

## Hosted checks

On 13 December 2026, production commit 677ac22 passed a live Chrome check against [Gatherly](https://gatherly-bengaluru.vercel.app/) with Neon PostgreSQL. The public endpoint returned ten events, and anonymous requests to the protected catalog returned 401. The check registered an account, signed out, confirmed a revoked token returned 401, signed back in with email and password and restored the authenticated profile after a refresh. Management returned 403 for the customer and 200 for the administrator. One free reservation was confirmed and then cancelled. Available seats returned to the initial count.

[GitHub Actions](https://github.com/sumitsingh-cyber/Event-Ticket-Booking-System/actions/runs/49116497377) also passed for 677ac22, including the Docker build.
