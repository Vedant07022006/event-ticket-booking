import mongoose from "mongoose";
import { ConflictError } from "../errors/app-error";
import { BookingModel } from "../models/booking.model";
import { EventCategory, EventModel } from "../models/event.model";
import { escapeRegex } from "../utils/escape-regex";

/** An event as the rest of the app sees it, free of Mongoose details. */
export interface EventRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  price: number;
  totalSeats: number;
  seatsAvailable: number;
}

/** The data needed to create an event. */
export type NewEvent = Omit<EventRecord, "id">;

/** The fields that may be changed when updating an event. */
export type EventChanges = Partial<
  Pick<NewEvent, "code" | "name" | "venue" | "category" | "startsAt" | "price">
>;

/** Optional filters for finding events. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** What happened when trying to delete an event. */
export type DeletionResult = "deleted" | "not-found" | "has-bookings";

/** What the rest of the app may ask of event storage. */
export interface EventRepository {
  create(data: NewEvent): Promise<EventRecord>;
  /** Events that start after the given moment and match the filters, soonest first. */
  findUpcoming(
    now: Date,
    criteria?: EventSearchCriteria,
  ): Promise<EventRecord[]>;
  /** Applies the changes and returns the updated event, or null if it does not exist. */
  update(id: string, changes: EventChanges): Promise<EventRecord | null>;
  /** Adds seats to the total and the available count; null if the event does not exist. */
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
  /** Deletes the event unless it has confirmed bookings. */
  deleteById(id: string): Promise<DeletionResult>;
}

/** MongoDB error code for a violated unique index. */
const DUPLICATE_KEY = 11000;

/** MongoDB implementation of EventRepository. */
export class MongoEventRepository implements EventRepository {
  async create(data: NewEvent): Promise<EventRecord> {
    try {
      const doc = await EventModel.create(data);
      return this.toRecord(doc);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async findUpcoming(
    now: Date,
    criteria: EventSearchCriteria = {},
  ): Promise<EventRecord[]> {
    const docs = await EventModel.find(this.buildFilter(now, criteria)).sort({
      startsAt: 1,
    });
    return docs.map((doc) => this.toRecord(doc));
  }

  async update(id: string, changes: EventChanges): Promise<EventRecord | null> {
    try {
      const doc = await EventModel.findByIdAndUpdate(
        id,
        { $set: changes },
        { new: true, runValidators: true },
      );
      return doc ? this.toRecord(doc) : null;
    } catch (error) {
      throw this.translate(error);
    }
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    // One atomic increment, so simultaneous requests never overwrite each other.
    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $inc: { totalSeats: seats, seatsAvailable: seats } },
      { new: true },
    );
    return doc ? this.toRecord(doc) : null;
  }

  async deleteById(id: string): Promise<DeletionResult> {
    const session = await mongoose.startSession();
    let result: DeletionResult = "not-found";

    try {
      await session.withTransaction(async () => {
        const hasBookings = await BookingModel.exists({
          eventId: id,
          status: "confirmed",
        }).session(session);
        if (hasBookings) {
          result = "has-bookings";
          return;
        }
        const doc = await EventModel.findByIdAndDelete(id, { session });
        result = doc ? "deleted" : "not-found";
      });
    } finally {
      await session.endSession();
    }

    return result;
  }

  /** The unique index on code is the single source of truth for duplicates. */
  private translate(error: unknown): unknown {
    if ((error as { code?: number }).code === DUPLICATE_KEY) {
      return new ConflictError("Event code already exists");
    }
    return error;
  }

  /** Builds the database filter. Text is matched literally and ignoring case. */
  private buildFilter(now: Date, criteria: EventSearchCriteria) {
    const hasPriceRange =
      criteria.minPrice !== undefined || criteria.maxPrice !== undefined;

    return {
      startsAt: {
        $gt: now,
        ...(criteria.from ? { $gte: criteria.from } : {}),
        ...(criteria.to ? { $lte: criteria.to } : {}),
      },
      ...(criteria.name
        ? { name: { $regex: escapeRegex(criteria.name), $options: "i" } }
        : {}),
      ...(criteria.venue
        ? { venue: { $regex: escapeRegex(criteria.venue), $options: "i" } }
        : {}),
      ...(criteria.category ? { category: criteria.category } : {}),
      ...(hasPriceRange
        ? {
            price: {
              ...(criteria.minPrice !== undefined
                ? { $gte: criteria.minPrice }
                : {}),
              ...(criteria.maxPrice !== undefined
                ? { $lte: criteria.maxPrice }
                : {}),
            },
          }
        : {}),
    };
  }

  private toRecord(doc: InstanceType<typeof EventModel>): EventRecord {
    return {
      id: doc.id,
      code: doc.code,
      name: doc.name,
      venue: doc.venue,
      category: doc.category as EventCategory,
      startsAt: doc.startsAt,
      price: doc.price,
      totalSeats: doc.totalSeats,
      seatsAvailable: doc.seatsAvailable,
    };
  }
}
