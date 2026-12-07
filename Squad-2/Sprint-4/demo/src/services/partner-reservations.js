const { computeVisitDate } = require('./package-booking');

function listPartnerReservations(store, partnerId) {
  return store.bookingItems
    .filter(item => item.itemType === 'ticket')
    .flatMap(item => {
      const booking = store.bookings.find(row => row.id === item.bookingId);
      const ticket = store.tickets.find(row => row.id === item.itemReferenceId);
      const destination = ticket && store.destinations.find(row => row.id === ticket.destinationId);
      if (!booking || !ticket || !destination || destination.managedByPartnerId !== partnerId) return [];
      if (!['paid', 'confirmed'].includes(booking.status)) return [];

      const packageLine = store.bookingItems.find(row => row.bookingId === booking.id && row.itemType === 'package');
      const tourPackage = packageLine && store.tourPackages.find(row => row.id === packageLine.itemReferenceId);
      const agent = tourPackage && store.partners.find(row => row.id === tourPackage.partnerId);
      const itineraryStop = tourPackage && (tourPackage.itineraryDetails || []).find(row =>
        row.destinationId === destination.id &&
        (!packageLine || computeVisitDate(packageLine.visitDate, row.day) === item.visitDate)
      );

      return [{
        reservation_id: item.id,
        booking_id: booking.id,
        booking_code: booking.bookingCode,
        package_id: tourPackage ? tourPackage.id : null,
        package_title: tourPackage ? tourPackage.title : 'Paket tur',
        agent_name: agent ? agent.businessName : 'Agen perjalanan',
        destination_id: destination.id,
        destination_name: destination.name,
        ticket_id: ticket.id,
        ticket_name: ticket.ticketName,
        visit_date: item.visitDate,
        visit_time: item.visitTime || (itineraryStop && itineraryStop.time) || null,
        quantity: item.quantity,
        payment_status: 'paid',
        reservation_status: booking.status,
        confirmed_at: booking.paidAt || booking.createdAt
      }];
    })
    .sort((a, b) => `${a.visit_date}-${a.booking_code}`.localeCompare(`${b.visit_date}-${b.booking_code}`));
}

module.exports = { listPartnerReservations };
