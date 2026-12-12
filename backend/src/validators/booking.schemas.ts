import { z } from "zod";

/** Rules for booking: a whole number of tickets, at least 1. Text and null are rejected. */
export const bookTicketsSchema = z.object({
  tickets: z
    .number()
    .int()
    .min(1, "Tickets must be a whole number of at least 1"),
});

/** The booking id in the URL must look like a MongoDB id. */
export const bookingIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid booking id"),
});
