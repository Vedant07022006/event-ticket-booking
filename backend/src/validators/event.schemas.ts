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

/** Rules for the optional filters of an event search. */
export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    { message: "must not be greater than maxPrice", path: ["minPrice"] },
  )
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: "must not be after to",
    path: ["from"],
  });
