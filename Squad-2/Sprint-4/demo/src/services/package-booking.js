function computeVisitDate(startDate, dayNumber) {
  const visitDate = new Date(`${startDate}T00:00:00Z`);
  visitDate.setUTCDate(visitDate.getUTCDate() + Number(dayNumber || 1) - 1);
  return visitDate.toISOString().slice(0, 10);
}

function getPackageBooking(store, bookingId) {
  const booking = store.bookings.find(row => row.id === bookingId);
  if (!booking) return { error: 'booking_not_found' };

  const packageLine = store.bookingItems.find(row => row.bookingId === bookingId && row.itemType === 'package');
  if (!packageLine) return { error: 'package_item_not_found' };

  const tourPackage = store.tourPackages.find(row => row.id === packageLine.itemReferenceId);
  if (!tourPackage) return { error: 'package_not_found' };

  return { booking, packageLine, tourPackage };
}

function expandTicketNeeds(store, bookingId) {
  const data = getPackageBooking(store, bookingId);
  if (data.error) return data;

  const { packageLine, tourPackage } = data;
  const grouped = new Map();

  for (const stop of tourPackage.itineraryDetails || []) {
    if (!stop.destinationId) continue;

    const mapping = store.packageTicketMappings.find(row =>
      row.packageId === tourPackage.id && row.destinationId === stop.destinationId
    );
    if (!mapping || !mapping.includedInPackage) continue;

    const ticket = store.tickets.find(row => row.id === mapping.ticketId && row.isActive);
    if (!ticket) return { error: `ticket_mapping_invalid:${stop.destinationId}` };

    const visitDate = computeVisitDate(packageLine.visitDate, stop.day);
    const quantity = Number(packageLine.quantity) * Number(mapping.ticketsPerParticipant || 1);
    if (!Number.isInteger(quantity) || quantity < 1) return { error: 'invalid_ticket_quantity' };

    const key = `${ticket.id}:${visitDate}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      grouped.set(key, {
        ticketId: ticket.id,
        destinationId: ticket.destinationId,
        visitDate,
        visitTime: stop.time || null,
        quantity
      });
    }
  }

  return { booking: data.booking, packageLine, tourPackage, needs: [...grouped.values()] };
}

module.exports = { computeVisitDate, getPackageBooking, expandTicketNeeds };
