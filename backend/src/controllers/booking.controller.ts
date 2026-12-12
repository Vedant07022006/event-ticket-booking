import { Response } from "express";
import { UnauthorizedError } from "../errors/app-error";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { BookingService } from "../services/booking.service";
import { bookTicketsSchema } from "../validators/booking.schemas";
import { eventIdParamsSchema } from "../validators/event.schemas";
import { validate } from "../validators/validate";

/** Handles HTTP requests for bookings. Business rules live in BookingService. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: eventId } = validate(eventIdParamsSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const booking = await this.bookingService.book({
      userId: req.user.id,
      eventId,
      tickets,
    });
    res.status(201).json({ booking });
  };
}
