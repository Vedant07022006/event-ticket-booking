import { ConflictError, NotFoundError } from "../errors/app-error";
import {
  BookingRecord,
  BookingRepository,
} from "../repositories/booking.repository";

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: number;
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
}
