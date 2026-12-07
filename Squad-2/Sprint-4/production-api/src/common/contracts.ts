export interface ConfirmTicketLine {
  ticket_id: string;
  visit_date: string;
  quantity: number;
}

export interface ConfirmBookingTicketsRequest {
  items: ConfirmTicketLine[];
  payment_ref?: string;
}
