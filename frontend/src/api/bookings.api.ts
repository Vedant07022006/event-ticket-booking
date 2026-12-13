import { BookingItem, BookingWithEvent } from "../types/api";
import { apiRequest } from "./client";

export async function bookTickets(
  eventId: string,
  tickets: number,
): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(
    `/api/events/${eventId}/book`,
    {
      method: "POST",
      body: { tickets },
    },
  );
  return data.booking;
}

export async function listMyBookings(): Promise<BookingWithEvent[]> {
  const data = await apiRequest<{ bookings: BookingWithEvent[] }>(
    "/api/bookings/me",
  );
  return data.bookings;
}

export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(
    `/api/bookings/${bookingId}/cancel`,
    {
      method: "POST",
    },
  );
  return data.booking;
}
