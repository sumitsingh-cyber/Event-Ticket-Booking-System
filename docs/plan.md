# Passline implementation plan

1. Establish HTTP tests against an isolated PostgreSQL schema. Start with identity, then event permissions and search, then booking and cancellation races. Commit failing examples before each implementation and refactor on green.
2. Build the React client against browser journeys. Use local art, a featured carousel, category shortcuts, price and date filters, a ticket wallet and admin forms. Keep the specified endpoints protected. Offer a read-only preview for visitors.
3. Exercise mobile and desktop, review failure paths, capture evidence, package migrations, CI, Docker, documentation and a verified Git bundle.

## Research decisions

Reviewed product pages and repository documentation only. No reference implementation imported.

- [Luma](https://lu.ma/) separates discovery and creation and leads with imagery. Internal tests, data model and implementation rights are not public on the landing page.
- [iansells2025](https://github.com/iansells2025/luma-clone) documents Next.js, Prisma, Postgres, JWT cookies and registrations with approval and hidden ticket types. No explicit test strategy or licence identified on its overview.
- [Makostya19](https://github.com/Makostya19/events-ticket-booking) separates a React client and Express API with PostgreSQL users, events, favourites and bookings. Its race script and responsive admin views informed test priorities. No licence identified on the overview.
- [sohamnetic](https://github.com/sohamnetic/ticket-booking) describes a Prisma seat map with holds, queues, Jest and live database checks. This kata needs general admission counts, so use one inventory row per event. No licence identified on the overview.
- [Eyevinn](https://github.com/Eyevinn/openevents) lists MIT, Next.js routes, Prisma, Vitest configuration and separate orders, ticket and organiser surfaces. Separate customer and operator views here too, without payment processing.

