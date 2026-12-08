import type { Reservation } from '../reservation-types';

// Data demo saja. Bentuknya mengikuti kontrak tampilan.
// API hanya mengirim booking paid/confirmed, jadi mock tidak berisi booking unpaid.
export const mockReservations: Reservation[] = [
  {
    reservation_id: 'RES-001', booking_id: 'BOOK-090', booking_code: 'NG-2026-0090',
    package_id: 'PKG-008', package_title: 'Wisata Bromo 2 Hari', agent_name: 'Agen Wisata Contoh',
    destination_id: 'DEST-015', destination_name: 'Kawah Bromo',
    ticket_id: 'TICKET-031', ticket_name: 'Tiket Domestik',
    visit_date: '2026-12-20', visit_time: null, quantity: 12,
    payment_status: 'paid', reservation_status: 'confirmed', confirmed_at: '2026-12-10T14:32:00+07:00',
  },
  {
    reservation_id: 'RES-002', booking_id: 'BOOK-090', booking_code: 'NG-2026-0090',
    package_id: 'PKG-008', package_title: 'Wisata Bromo 2 Hari', agent_name: 'Agen Wisata Contoh',
    destination_id: 'DEST-015', destination_name: 'Kawah Bromo',
    ticket_id: 'TICKET-032', ticket_name: 'Tiket Mancanegara',
    visit_date: '2026-12-20', visit_time: '05:00', quantity: 3,
    payment_status: 'paid', reservation_status: 'confirmed', confirmed_at: '2026-12-10T14:32:00+07:00',
  },
  {
    reservation_id: 'RES-003', booking_id: 'BOOK-094', booking_code: 'NG-2026-0094',
    package_id: 'PKG-011', package_title: 'Jelajah Jawa Timur 3 Hari', agent_name: 'Nusa Trip Organizer',
    destination_id: 'DEST-015', destination_name: 'Kawah Bromo',
    ticket_id: 'TICKET-031', ticket_name: 'Tiket Domestik',
    visit_date: '2026-12-27', visit_time: null, quantity: 25,
    payment_status: 'paid', reservation_status: 'paid', confirmed_at: null,
  },
];
