import { EventModel } from "../../src/models/event.model";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A date a number of days from now. Negative numbers give a date in the past. */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

let counter = 0;

/** Inserts an event straight into the test database, with sensible defaults. */
export async function createEvent(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return EventModel.create({
    code: `EVT-${counter}`,
    name: "Test Event",
    venue: "Test Venue",
    category: "concert",
    startsAt: daysFromNow(7),
    price: 500,
    totalSeats: 100,
    seatsAvailable: 100,
    ...overrides,
  });
}
