import { ConflictError } from "../errors/app-error";
import { EventCategory, EventModel } from "../models/event.model";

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

/** What the rest of the app may ask of event storage. */
export interface EventRepository {
  create(data: NewEvent): Promise<EventRecord>;
  /** Events that start after the given moment, soonest first. */
  findUpcoming(now: Date): Promise<EventRecord[]>;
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
      // The unique index on code is the single source of truth for duplicates.
      if ((error as { code?: number }).code === DUPLICATE_KEY) {
        throw new ConflictError("Event code already exists");
      }
      throw error;
    }
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    const docs = await EventModel.find({ startsAt: { $gt: now } }).sort({
      startsAt: 1,
    });
    return docs.map((doc) => this.toRecord(doc));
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
