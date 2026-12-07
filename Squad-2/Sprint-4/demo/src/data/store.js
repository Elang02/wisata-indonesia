function createStore() {
  return {
    partners: [
      { id: 'PARTNER-DEST-01', businessName: 'Pengelola Bromo' },
      { id: 'AGENT-01', businessName: 'Jelajah Nusantara' }
    ],
    destinations: [
      { id: 'DEST-01', name: 'Kawah Bromo', managedByPartnerId: 'PARTNER-DEST-01' }
    ],
    tickets: [
      {
        id: 'TICKET-01',
        destinationId: 'DEST-01',
        ticketName: 'Tiket Domestik Weekday',
        visitorType: 'domestic',
        dayType: 'weekday',
        dailyQuota: 100,
        isActive: true
      }
    ],
    tourPackages: [
      {
        id: 'PKG-01',
        partnerId: 'AGENT-01',
        title: 'Wisata Bromo 2 Hari',
        durationDays: 2,
        basePrice: 1250000,
        itineraryDetails: [
          { day: 1, time: '09:00', activity: 'Kunjungan Kawah Bromo', destinationId: 'DEST-01' }
        ]
      }
    ],
    // Demo-only mapping: production schema has destination_id, not ticket_id, here.
    packageTicketMappings: [
      { packageId: 'PKG-01', destinationId: 'DEST-01', ticketId: 'TICKET-01', ticketsPerParticipant: 1, includedInPackage: true }
    ],
    bookings: [
      { id: 'BOOK-001', bookingCode: 'NG-2026-0001', userId: 'USER-01', totalAmount: 15000000, status: 'unpaid', expiresAt: '2026-12-10T15:00:00+07:00', createdAt: '2026-12-10T14:30:00+07:00' },
      { id: 'BOOK-002', bookingCode: 'NG-2026-0002', userId: 'USER-02', totalAmount: 5000000, status: 'unpaid', expiresAt: '2026-12-10T15:00:00+07:00', createdAt: '2026-12-10T14:35:00+07:00' }
    ],
    // Demo assumes package-line quantity is pax; confirm this meaning with Squad 3.
    bookingItems: [
      { id: 'BI-PKG-001', bookingId: 'BOOK-001', itemType: 'package', itemReferenceId: 'PKG-01', visitDate: '2026-12-20', quantity: 12, pricePerUnit: 1250000, subtotal: 15000000 },
      { id: 'BI-PKG-002', bookingId: 'BOOK-002', itemType: 'package', itemReferenceId: 'PKG-01', visitDate: '2026-12-20', quantity: 4, pricePerUnit: 1250000, subtotal: 5000000 }
    ]
  };
}

module.exports = { createStore };
