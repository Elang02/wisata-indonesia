function soldQuantity(store, ticketId, visitDate) {
  return store.bookingItems
    .filter(item => item.itemType === 'ticket' && item.itemReferenceId === ticketId && item.visitDate === visitDate)
    .filter(item => {
      const booking = store.bookings.find(row => row.id === item.bookingId);
      return booking && ['paid', 'confirmed'].includes(booking.status);
    })
    .reduce((sum, item) => sum + item.quantity, 0);
}

function remainingQuota(store, ticketId, visitDate) {
  const ticket = store.tickets.find(row => row.id === ticketId);
  if (!ticket) return null;
  return ticket.dailyQuota - soldQuantity(store, ticketId, visitDate);
}

module.exports = { soldQuantity, remainingQuota };
