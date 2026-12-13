import { ConflictError, NotFoundError } from "../errors/app-error";
import { EventCategory } from "../models/event.model";
import {
  EventChanges,
  EventRecord,
  EventRepository,
  EventSearchCriteria,
} from "../repositories/event.repository";

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  price: number;
  totalSeats: number;
}

const EVENT_NOT_FOUND = "Event not found";

export class EventService {
  constructor(private readonly events: EventRepository) {}

  /** Creates an event. All seats are available when it is created. */
  async create(input: CreateEventInput): Promise<EventRecord> {
    return this.events.create({ ...input, seatsAvailable: input.totalSeats });
  }

  /** Lists events that have not started yet, soonest first. */
  async listUpcoming(now: Date = new Date()): Promise<EventRecord[]> {
    return this.events.findUpcoming(now);
  }

  /** Lists upcoming events that match every filter given. */
  async search(
    criteria: EventSearchCriteria,
    now: Date = new Date(),
  ): Promise<EventRecord[]> {
    return this.events.findUpcoming(now, criteria);
  }

  /** Changes the given fields of an event. */
  async update(id: string, changes: EventChanges): Promise<EventRecord> {
    const event = await this.events.update(id, changes);
    if (!event) {
      throw new NotFoundError(EVENT_NOT_FOUND);
    }
    return event;
  }

  /** Adds seats to an event's total and available count. */
  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const event = await this.events.addSeats(id, seats);
    if (!event) {
      throw new NotFoundError(EVENT_NOT_FOUND);
    }
    return event;
  }

  /** Deletes an event, unless people still hold confirmed bookings for it. */
  async delete(id: string): Promise<void> {
    const outcome = await this.events.deleteById(id);
    if (outcome === "not-found") {
      throw new NotFoundError(EVENT_NOT_FOUND);
    }
    if (outcome === "has-bookings") {
      throw new ConflictError(
        "Cannot delete an event that has confirmed bookings",
      );
    }
  }
}
