import { Schema, model } from "mongoose";

export const BOOKING_STATUSES = ["confirmed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const bookingSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    tickets: { type: Number, required: true, min: 1 },
    // Ticket price at the time of booking multiplied by the number of tickets.
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      default: "confirmed",
    },
  },
  { timestamps: true },
);

export const BookingModel = model("Booking", bookingSchema);
