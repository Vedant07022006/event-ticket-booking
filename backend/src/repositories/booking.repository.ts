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

export interface ReservationRequest {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}

/** What happened when trying to reserve seats. */
export type ReservationResult =
  | { status: "booked"; booking: BookingRecord }
  | { status: "event-not-found" }
  | { status: "event-started" }
  | { status: "not-enough-seats" };

/** What the rest of the app may ask of booking storage. */
export interface BookingRepository {
  reserve(request: ReservationRequest): Promise<ReservationResult>;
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
