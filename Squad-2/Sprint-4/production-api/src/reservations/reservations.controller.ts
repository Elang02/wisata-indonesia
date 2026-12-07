import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ReservationsService } from './reservations.service';

@Controller()
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post('bookings/:bookingId/confirm-tickets')
  @HttpCode(HttpStatus.OK)
  confirmTickets(
    @Param('bookingId') bookingId: string,
    @Body() body: { items?: unknown; payment_ref?: unknown },
  ) {
    const paymentRef = typeof body?.payment_ref === 'string' && body.payment_ref.trim() ? body.payment_ref.trim() : undefined;
    return this.reservations.confirmBookingTickets(bookingId, body?.items, paymentRef);
  }

  @Get('partners/:partnerId/ticket-reservations')
  listPartnerReservations(
    @Param('partnerId') partnerId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reservations.listPartnerReservations(partnerId, from, to);
  }

  @Get('tickets/:ticketId/availability')
  availability(@Param('ticketId') ticketId: string, @Query('visit_date') visitDate: string) {
    return this.reservations.getAvailability(ticketId, visitDate);
  }
}
