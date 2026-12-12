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

/** Rules for updating an event: any of the editable fields, at least one. Seats are not editable here. */
export const updateEventSchema = createEventSchema
  .pick({
    code: true,
    name: true,
    venue: true,
    category: true,
    startsAt: true,
    price: true,
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: "Provide at least one field to update",
  });

/** Rules for adding seats: a whole number of at least 1. Text is rejected. */
export const addSeatsSchema = z.object({
  seats: z.number().int().min(1, "Seats must be a whole number of at least 1"),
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

/** Rules for the event id in a URL: a 24-character hexadecimal id. */
export const eventIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid event id"),
});
