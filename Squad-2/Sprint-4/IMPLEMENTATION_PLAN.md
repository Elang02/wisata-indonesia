# Sprint 4 Squad 2 — Paid Package Ticket Reservation

**Goal:** Implement Issue #17 within Sprint 4 capacity: receive tour-package booking confirmation, verify remaining ticket quota for the visit date, record ticket reservations (`booking_items` with `item_type = 'ticket'`) so quota decreases accurately, and expose confirmed reservations to destination partners.

**Structure:**
- `demo/` — Dependency-free Node.js prototype + minimal partner/checkout UI for quick demonstration.
- `production-api/` — Clean NestJS + PostgreSQL module aligned with the NusantaraGo blueprint tables (`bookings`, `booking_items`, `tour_packages`, `package_items`, `destination_tickets`, `destinations`, `partners`).

## Sprint 4 Scope & Boundaries

- `bookings.status` carries transaction status (`unpaid`, `paid`, `confirmed`, `cancelled`); `booking_items` has no separate status column.
- `destination_tickets.daily_quota` stays as static daily capacity; sold quantity is derived from `booking_items` (`item_type = 'ticket'`) whose parent booking is `paid` or `confirmed`.
- Included package tickets are recorded with `price_per_unit = 0` and `subtotal = 0` so package prices are not double-charged.
- Concurrency protection uses PostgreSQL transactions and row locks (`FOR UPDATE` on `destination_tickets`).
- Temporary 15-minute checkout inventory holds (Redis Redlock) are intentionally deferred to **Sprint 5** (Roadmap Issue #30) to keep Sprint 4 focused and non-overengineered.
