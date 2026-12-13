import { BookingModel, BookingStatus } from "../../src/models/booking.model";

interface BookingOverrides {
  userId: string;
  eventId: string;
  tickets?: number;
  bookedAt?: Date;
  status?: BookingStatus;
}

/** Inserts a booking straight into the test database. The price is 500 per ticket. */
export async function createBooking(overrides: BookingOverrides) {
  const tickets = overrides.tickets ?? 2;
  return BookingModel.create({
    totalPrice: tickets * 500,
    bookedAt: new Date(),
    status: "confirmed",
    ...overrides,
    tickets,
  });
}
