import { z } from "zod";
import { EVENT_CATEGORIES } from "../models/event.model";

/** Rules for the data an admin sends to create an event. */
export const createEventSchema = z.object({
  code: z.string().trim().toUpperCase().min(1, "Event code is required"),
  name: z.string().trim().min(1, "Name is required"),
  venue: z.string().trim().min(1, "Venue is required"),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.coerce.date(),
  price: z.number().int().min(0, "Price must be 0 or more"),
  totalSeats: z
    .number()
    .int()
    .min(1, "Seats must be a whole number of at least 1"),
});
