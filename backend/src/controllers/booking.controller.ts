import { Response } from "express";
import { UnauthorizedError } from "../errors/app-error";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { BookingService } from "../services/booking.service";
import {
  bookingIdParamsSchema,
  bookTicketsSchema,
} from "../validators/booking.schemas";
import { eventIdParamsSchema } from "../validators/event.schemas";
import { validate } from "../validators/validate";

/** Handles HTTP requests for bookings. Business rules live in BookingService. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: eventId } = validate(eventIdParamsSchema, req.params);
    const { tickets } = validate(bookTicketsSchema, req.body);
    const userId = this.requireUserId(req);

    const booking = await this.bookingService.book({
      userId,
      eventId,
      tickets,
    });
    res.status(201).json({ booking });
  };

  listMine = async (
    req: AuthenticatedRequest,
    res: Response,
  ): Promise<void> => {
    const bookings = await this.bookingService.listMine(
      this.requireUserId(req),
    );
    res.status(200).json({ bookings });
  };

  cancel = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: bookingId } = validate(bookingIdParamsSchema, req.params);
    const userId = this.requireUserId(req);

    const booking = await this.bookingService.cancel({ bookingId, userId });
    res.status(200).json({ booking });
  };

  private requireUserId(req: AuthenticatedRequest): string {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }
    return req.user.id;
  }
}
