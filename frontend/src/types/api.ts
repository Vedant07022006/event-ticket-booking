export type UserRole = "user" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  totalSeats: number;
  seatsAvailable: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | "";
  from?: string;
  to?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
}

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  totalSeats: number;
}

export type UpdateEventInput = Partial<Omit<CreateEventInput, "totalSeats">>;

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingItem {
  event: {
    name: string;
    venue: string;
    startsAt: string;
  } | null;
}

export interface ApiErrorPayload {
  error?: string;
}
