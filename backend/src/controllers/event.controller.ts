import { Request, Response } from "express";
import { EventService } from "../services/event.service";
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamsSchema,
  searchEventsSchema,
  updateEventSchema,
} from "../validators/event.schemas";
import { validate } from "../validators/validate";

/** Handles HTTP requests for events. Business rules live in EventService. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = validate(createEventSchema, req.body);
    const event = await this.eventService.create(input);
    res.status(201).json({ event });
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.status(200).json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const criteria = validate(searchEventsSchema, req.query);
    const events = await this.eventService.search(criteria);
    res.status(200).json({ events });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(eventIdParamsSchema, req.params);
    const changes = validate(updateEventSchema, req.body);
    const event = await this.eventService.update(id, changes);
    res.status(200).json({ event });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(eventIdParamsSchema, req.params);
    const { seats } = validate(addSeatsSchema, req.body);
    const event = await this.eventService.addSeats(id, seats);
    res.status(200).json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(eventIdParamsSchema, req.params);
    await this.eventService.delete(id);
    res.status(204).send();
  };
}
