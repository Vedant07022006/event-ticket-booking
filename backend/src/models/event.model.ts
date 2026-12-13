import { Schema, model } from "mongoose";

/** Kinds of event the system supports. */
export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "other",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    startsAt: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    totalSeats: { type: Number, required: true, min: 1 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export const EventModel = model("Event", eventSchema);
