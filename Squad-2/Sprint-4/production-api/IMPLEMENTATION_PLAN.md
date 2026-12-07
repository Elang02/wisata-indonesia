# Production API — Sprint 4 Squad 2

## Implemented (Sprint 4 Scope)

- NestJS REST API separated into health, infrastructure (PostgreSQL pool), and reservation modules.
- Uses blueprint PostgreSQL tables (`bookings`, `booking_items`, `tour_packages`, `package_items`, `destination_tickets`, `destinations`, `partners`) without adding competing schema.
- Atomic booking ticket confirmation (`POST /bookings/:bookingId/confirm-tickets`) locks target `destination_tickets` rows (`FOR UPDATE`), checks remaining daily quota by `ticket_id` and `visit_date`, inserts `booking_items` (`item_type = 'ticket'`, zero price so bundles are not double-charged), and updates `bookings.status` to `confirmed`.
- Idempotent confirmation when `bookings.status` is already `confirmed`.
- Availability endpoint (`GET /tickets/:ticketId/availability`) and partner reservation listing (`GET /partners/:partnerId/ticket-reservations`).
- `openapi.yaml`, `.env.example`, and `README.md` aligned to Sprint 4 scope.
