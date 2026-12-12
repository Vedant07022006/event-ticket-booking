import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../errors/app-error";
import {
  BookingRecord,
  BookingRepository,
  BookingWithEvent,
} from "../repositories/booking.repository";

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export interface CancelBookingInput {
  bookingId: string;
  userId: string;
}

export class BookingService {
  constructor(private readonly bookings: BookingRepository) {}

  /** Books tickets for a user, or explains why it is not possible. */
  async book(
    input: BookTicketsInput,
    now: Date = new Date(),
  ): Promise<BookingRecord> {
    const result = await this.bookings.reserve({ ...input, now });

    switch (result.status) {
      case "booked":
        return result.booking;
      case "event-not-found":
        throw new NotFoundError("Event not found");
      case "event-started":
        throw new ConflictError("Event has already started");
      case "not-enough-seats":
        throw new ConflictError("Not enough seats available");
    }
  }

  /** Lists the bookings of one user, newest first. */
  listMine(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }

  /** Cancels a booking owned by the user, or explains why it is not possible. */
  async cancel(
    input: CancelBookingInput,
    now: Date = new Date(),
  ): Promise<BookingRecord> {
    const result = await this.bookings.cancel({ ...input, now });

    switch (result.status) {
      case "cancelled":
        return result.booking;
      case "booking-not-found":
        throw new NotFoundError("Booking not found");
      case "not-owner":
        throw new ForbiddenError("You can only cancel your own bookings");
      case "already-cancelled":
        throw new ConflictError("Booking is already cancelled");
      case "event-started":
        throw new ConflictError("Event has already started");
    }
  }
}
