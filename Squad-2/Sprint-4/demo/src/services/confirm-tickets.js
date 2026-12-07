const { expandTicketNeeds, getPackageBooking } = require('./package-booking');
const { remainingQuota } = require('./inventory');

function confirmBookingTickets(store, bookingId, payload = {}) {
  const expanded = expandTicketNeeds(store, bookingId);
  if (expanded.error) return { status: 404, body: { error: expanded.error } };

  const { booking, needs } = expanded;
  if (booking.status === 'confirmed') {
    const existingItems = store.bookingItems.filter(
      item => item.bookingId === booking.id && item.itemType === 'ticket'
    );
    return {
      status: 200,
      body: {
        ok: true,
        idempotent: true,
        booking_id: booking.id,
        booking_status: booking.status,
        ticket_reservations_created: existingItems.length,
        items: existingItems
      }
    };
  }

  if (booking.status !== 'unpaid' && booking.status !== 'paid') {
    return { status: 409, body: { error: 'booking_cannot_be_confirmed', booking_status: booking.status } };
  }

  for (const need of needs) {
    const remaining = remainingQuota(store, need.ticketId, need.visitDate);
    if (remaining === null || remaining < need.quantity) {
      return {
        status: 409,
        body: {
          error: 'out_of_stock',
          ticket_id: need.ticketId,
          visit_date: need.visitDate,
          remaining_quota: Math.max(0, remaining || 0)
        }
      };
    }
  }

  const createdItems = needs.map((need, index) => ({
    id: `BI-TICKET-${booking.id}-${index + 1}`,
    bookingId: booking.id,
    itemType: 'ticket',
    itemReferenceId: need.ticketId,
    visitDate: need.visitDate,
    quantity: need.quantity,
    // Demo assumes the ticket is included in package price; no extra charge.
    pricePerUnit: 0,
    subtotal: 0,
    visitTime: need.visitTime
  }));

  store.bookingItems.push(...createdItems);
  booking.status = 'confirmed';
  booking.paidAt = payload.paid_at || new Date().toISOString();
  booking.paymentGatewayRef = payload.payment_ref || payload.payment_id || null;

  return {
    status: 200,
    body: {
      ok: true,
      booking_id: booking.id,
      booking_status: booking.status,
      ticket_reservations_created: createdItems.length,
      items: createdItems
    }
  };
}

function cancelBooking(store, bookingId) {
  const data = getPackageBooking(store, bookingId);
  if (data.error) return { status: 404, body: { error: data.error } };

  const { booking } = data;
  if (booking.status === 'cancelled') {
    return { status: 200, body: { ok: true, idempotent: true, booking_id: booking.id, booking_status: booking.status } };
  }
  if (booking.status !== 'unpaid') {
    return { status: 409, body: { error: 'booking_cannot_be_cancelled', booking_status: booking.status } };
  }

  booking.status = 'cancelled';
  return {
    status: 200,
    body: {
      ok: true,
      booking_id: booking.id,
      booking_status: booking.status,
      ticket_reservations_created: 0
    }
  };
}

module.exports = { confirmBookingTickets, cancelBooking };
