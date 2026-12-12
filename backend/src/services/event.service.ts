import { EventCategory } from "../models/event.model";
import {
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
}
