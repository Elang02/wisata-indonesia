const test = require('node:test');
const assert = require('node:assert/strict');
const { createStore } = require('../src/data/store');
const { remainingQuota, soldQuantity } = require('../src/services/inventory');
const { confirmBookingTickets, cancelBooking } = require('../src/services/confirm-tickets');
const { listPartnerReservations } = require('../src/services/partner-reservations');

test('confirmBookingTickets checks and deducts quota, then shows in partner reservations', () => {
  const store = createStore();
  assert.equal(remainingQuota(store, 'TICKET-01', '2026-12-20'), 100);

  const result = confirmBookingTickets(store, 'BOOK-001', { payment_ref: 'PAY-1' });
  assert.equal(result.status, 200);
  assert.equal(result.body.booking_status, 'confirmed');
  assert.equal(result.body.ticket_reservations_created, 1);

  assert.equal(soldQuantity(store, 'TICKET-01', '2026-12-20'), 12);
  assert.equal(remainingQuota(store, 'TICKET-01', '2026-12-20'), 88);

  const partnerList = listPartnerReservations(store, 'PARTNER-DEST-01');
  assert.equal(partnerList.length, 1);
  assert.equal(partnerList[0].booking_code, 'NG-2026-0001');
  assert.equal(partnerList[0].quantity, 12);

  // Other partners must not see this destination's reservations.
  assert.equal(listPartnerReservations(store, 'AGENT-01').length, 0);
});

test('confirmBookingTickets is idempotent when called twice', () => {
  const store = createStore();
  confirmBookingTickets(store, 'BOOK-001');
  const retry = confirmBookingTickets(store, 'BOOK-001');

  assert.equal(retry.status, 200);
  assert.equal(retry.body.idempotent, true);
  assert.equal(soldQuantity(store, 'TICKET-01', '2026-12-20'), 12);
});

test('confirmBookingTickets rejects when remaining quota is insufficient', () => {
  const store = createStore();
  store.tickets[0].dailyQuota = 10;

  const result = confirmBookingTickets(store, 'BOOK-001');
  assert.equal(result.status, 409);
  assert.equal(result.body.error, 'out_of_stock');
  assert.equal(result.body.remaining_quota, 10);
  assert.equal(store.bookings[0].status, 'unpaid');
  assert.equal(soldQuantity(store, 'TICKET-01', '2026-12-20'), 0);
});

test('cancelBooking marks booking cancelled without reducing quota', () => {
  const store = createStore();
  const result = cancelBooking(store, 'BOOK-002');

  assert.equal(result.status, 200);
  assert.equal(result.body.booking_status, 'cancelled');
  assert.equal(remainingQuota(store, 'TICKET-01', '2026-12-20'), 100);
  assert.equal(listPartnerReservations(store, 'PARTNER-DEST-01').length, 0);
});

test('aggregates multiple itinerary stops on the same ticket and visit date before checking quota', () => {
  const store = createStore();
  store.tickets[0].dailyQuota = 15;
  store.tourPackages[0].itineraryDetails.push({
    day: 1,
    time: '14:00',
    activity: 'Kunjungan sore',
    destinationId: 'DEST-01'
  });

  // 12 pax * 2 stops on day 1 = 24 tickets > 15 quota
  const result = confirmBookingTickets(store, 'BOOK-001');
  assert.equal(result.status, 409);
  assert.equal(result.body.error, 'out_of_stock');
  assert.equal(soldQuantity(store, 'TICKET-01', '2026-12-20'), 0);
});
