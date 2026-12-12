import mongoose from "mongoose";
import { BookingModel, BookingStatus } from "../models/booking.model";
import { EventModel } from "../models/event.model";

/** A booking as the rest of the app sees it, free of Mongoose details. */
export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

/** A booking together with a summary of its event, for the My Bookings page. */
export interface BookingWithEvent extends BookingRecord {
  event: { name: string; venue: string; startsAt: Date } | null;
}

export interface ReservationRequest {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}

export interface CancellationRequest {
  bookingId: string;
  userId: string;
  now: Date;
}

/** What happened when trying to reserve seats. */
export type ReservationResult =
  | { status: "booked"; booking: BookingRecord }
  | { status: "event-not-found" }
  | { status: "event-started" }
  | { status: "not-enough-seats" };

/** What happened when trying to cancel a booking. */
export type CancellationResult =
  | { status: "cancelled"; booking: BookingRecord }
  | { status: "booking-not-found" }
  | { status: "not-owner" }
  | { status: "already-cancelled" }
  | { status: "event-started" };

/** What the rest of the app may ask of booking storage. */
export interface BookingRepository {
  reserve(request: ReservationRequest): Promise<ReservationResult>;
  findByUser(userId: string): Promise<BookingWithEvent[]>;
  cancel(request: CancellationRequest): Promise<CancellationResult>;
}

/** MongoDB implementation of BookingRepository. */
export class MongoBookingRepository implements BookingRepository {
  /**
   * Takes the seats and saves the booking in one transaction.
   * The seat update is conditional, so two requests can never take the same seat.
   */
  async reserve(request: ReservationRequest): Promise<ReservationResult> {
    const { userId, eventId, tickets, now } = request;
    const session = await mongoose.startSession();
    let result: ReservationResult | undefined;

    try {
      // withTransaction retries on write conflicts, which happen when requests race.
      await session.withTransaction(async () => {
        const event = await EventModel.findOneAndUpdate(
          {
            _id: eventId,
            seatsAvailable: { $gte: tickets },
            startsAt: { $gt: now },
          },
          { $inc: { seatsAvailable: -tickets } },
          { new: true, session },
        );

        if (!event) {
          result = await this.explainFailure(eventId, now, session);
          return;
        }

        const [doc] = await BookingModel.create(
          [
            {
              userId,
              eventId,
              tickets,
              totalPrice: event.price * tickets,
              bookedAt: now,
              status: "confirmed",
            },
          ],
          { session },
        );
        result = { status: "booked", booking: this.toRecord(doc) };
      });
    } finally {
      await session.endSession();
    }

    return result as ReservationResult;
  }

  /** Lists a user's bookings, newest first, each with a summary of its event. */
  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const docs = await BookingModel.find({ userId }).sort({ bookedAt: -1 });
    const events = await EventModel.find({
      _id: { $in: docs.map((doc) => doc.eventId) },
    });
    const eventsById = new Map(events.map((event) => [event.id, event]));

    return docs.map((doc) => {
      const event = eventsById.get(doc.eventId.toString());
      return {
        ...this.toRecord(doc),
        event: event
          ? { name: event.name, venue: event.venue, startsAt: event.startsAt }
          : null,
      };
    });
  }

  /**
   * Cancels a booking and gives its seats back in one transaction.
   * The status change is conditional, so a double cancel returns the seats only once.
   */
  async cancel(request: CancellationRequest): Promise<CancellationResult> {
    const { bookingId, userId, now } = request;
    const session = await mongoose.startSession();
    let result: CancellationResult | undefined;

    try {
      await session.withTransaction(async () => {
        const booking = await BookingModel.findById(bookingId).session(session);
        if (!booking) {
          result = { status: "booking-not-found" };
          return;
        }
        if (booking.userId.toString() !== userId) {
          result = { status: "not-owner" };
          return;
        }
        if (booking.status === "cancelled") {
          result = { status: "already-cancelled" };
          return;
        }

        const event = await EventModel.findById(booking.eventId).session(
          session,
        );
        if (event && event.startsAt.getTime() <= now.getTime()) {
          result = { status: "event-started" };
          return;
        }

        // Only one of several racing requests can move confirmed -> cancelled.
        const updated = await BookingModel.findOneAndUpdate(
          { _id: bookingId, status: "confirmed" },
          { $set: { status: "cancelled" } },
          { new: true, session },
        );
        if (!updated) {
          result = { status: "already-cancelled" };
          return;
        }

        await EventModel.updateOne(
          { _id: booking.eventId },
          { $inc: { seatsAvailable: booking.tickets } },
          { session },
        );
        result = { status: "cancelled", booking: this.toRecord(updated) };
      });
    } finally {
      await session.endSession();
    }

    return result as CancellationResult;
  }

  /** Works out why the conditional seat update matched nothing. */
  private async explainFailure(
    eventId: string,
    now: Date,
    session: mongoose.ClientSession,
  ): Promise<ReservationResult> {
    const event = await EventModel.findById(eventId).session(session);
    if (!event) {
      return { status: "event-not-found" };
    }
    if (event.startsAt.getTime() <= now.getTime()) {
      return { status: "event-started" };
    }
    return { status: "not-enough-seats" };
  }

  private toRecord(doc: InstanceType<typeof BookingModel>): BookingRecord {
    return {
      id: doc.id,
      userId: doc.userId.toString(),
      eventId: doc.eventId.toString(),
      tickets: doc.tickets,
      totalPrice: doc.totalPrice,
      bookedAt: doc.bookedAt,
      status: doc.status as BookingStatus,
    };
  }
}
