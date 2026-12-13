import {
  CreateEventInput,
  EventItem,
  EventSearchParams,
  UpdateEventInput,
} from "../types/api";
import { apiRequest } from "./client";

export async function listUpcomingEvents(): Promise<EventItem[]> {
  const data = await apiRequest<{ events: EventItem[] }>("/api/events");
  return data.events;
}

export async function searchEvents(
  params: EventSearchParams,
): Promise<EventItem[]> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  const path = qs ? `/api/events/search?${qs}` : "/api/events/search";
  const data = await apiRequest<{ events: EventItem[] }>(path);
  return data.events;
}

export async function createEvent(input: CreateEventInput): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>("/api/events", {
    method: "POST",
    body: input,
  });
  return data.event;
}

export async function updateEvent(
  id: string,
  changes: UpdateEventInput,
): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/api/events/${id}`, {
    method: "PUT",
    body: changes,
  });
  return data.event;
}

export async function addEventSeats(
  id: string,
  seats: number,
): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(
    `/api/events/${id}/add-seats`,
    {
      method: "POST",
      body: { seats },
    },
  );
  return data.event;
}

export function deleteEvent(id: string): Promise<void> {
  return apiRequest<void>(`/api/events/${id}`, { method: "DELETE" });
}
