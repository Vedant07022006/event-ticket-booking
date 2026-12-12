import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { BookingModel } from "../src/models/booking.model";
import { EventModel } from "../src/models/event.model";
import { createUserWithToken } from "./helpers/auth";
import { createBooking } from "./helpers/bookings";
import { clearTestDb, connectTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent, daysFromNow } from "./helpers/events";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const userIdOf = (token: string) =>
  (jwt.decode(token) as jwt.JwtPayload).sub as string;
const seatsLeft = async (eventId: string) =>
  (await EventModel.findById(eventId))!.seatsAvailable;
const statusOf = async (bookingId: string) =>
  (await BookingModel.findById(bookingId))!.status;

describe("bookings: view and cancel", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  describe("GET /api/bookings/me", () => {
    it("rejects a request without a token with 401", async () => {
      const res = await request(app).get("/api/bookings/me");

      expect(res.status).toBe(401);
    });

    it("returns only my bookings, newest first, with event details", async () => {
      const { token } = await createUserWithToken("user");
      const { token: otherToken } = await createUserWithToken("admin");
      const concert = await createEvent({
        code: "A1",
        name: "Jazz Evening",
        venue: "Hall 1",
      });
      const match = await createEvent({
        code: "B2",
        name: "Cup Final",
        venue: "Stadium",
      });
      await createBooking({
        userId: userIdOf(token),
        eventId: concert.id,
        tickets: 2,
        bookedAt: new Date("2026-12-01T10:00:00Z"),
      });
      await createBooking({
        userId: userIdOf(token),
        eventId: match.id,
        tickets: 3,
        bookedAt: new Date("2026-12-05T10:00:00Z"),
        status: "cancelled",
      });
      await createBooking({
        userId: userIdOf(otherToken),
        eventId: concert.id,
      });

      const res = await request(app).get("/api/bookings/me").set(bearer(token));

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      expect(res.body.bookings[0]).toMatchObject({
        eventId: match.id,
        tickets: 3,
        totalPrice: 1500,
        status: "cancelled",
        event: { name: "Cup Final", venue: "Stadium" },
      });
      expect(res.body.bookings[1]).toMatchObject({
        eventId: concert.id,
        tickets: 2,
        status: "confirmed",
        event: { name: "Jazz Evening", venue: "Hall 1" },
      });
      expect(typeof res.body.bookings[0].id).toBe("string");
      expect(typeof res.body.bookings[0].event.startsAt).toBe("string");
    });

    it("returns an empty list when I have no bookings", async () => {
      const { token } = await createUserWithToken("user");

      const res = await request(app).get("/api/bookings/me").set(bearer(token));

      expect(res.status).toBe(200);
      expect(res.body.bookings).toEqual([]);
    });
  });

  describe("POST /api/bookings/:id/cancel", () => {
    const cancel = (id: string, token?: string) => {
      const req = request(app).post(`/api/bookings/${id}/cancel`);
      return token ? req.set(bearer(token)) : req;
    };

    it("rejects a request without a token with 401", async () => {
      const res = await cancel(new mongoose.Types.ObjectId().toString());

      expect(res.status).toBe(401);
    });

    it("cancels my booking and gives the seats back", async () => {
      const { token } = await createUserWithToken("user");
      const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
      const booking = await createBooking({
        userId: userIdOf(token),
        eventId: event.id,
        tickets: 3,
      });

      const res = await cancel(booking.id, token);

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({
        id: booking.id,
        status: "cancelled",
        tickets: 3,
      });
      expect(await seatsLeft(event.id)).toBe(10);
      expect(await statusOf(booking.id)).toBe("cancelled");
    });

    it("does not let someone else cancel my booking, even an admin", async () => {
      const { token } = await createUserWithToken("user");
      const { token: adminToken } = await createUserWithToken("admin");
      const event = await createEvent({ totalSeats: 10, seatsAvailable: 8 });
      const booking = await createBooking({
        userId: userIdOf(token),
        eventId: event.id,
        tickets: 2,
      });

      const res = await cancel(booking.id, adminToken);

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/own bookings/i);
      expect(await statusOf(booking.id)).toBe("confirmed");
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it("returns 404 for an unknown booking", async () => {
      const { token } = await createUserWithToken("user");

      const res = await cancel(new mongoose.Types.ObjectId().toString(), token);

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/booking not found/i);
    });

    it("returns 400 for a malformed booking id", async () => {
      const { token } = await createUserWithToken("user");

      const res = await cancel("123", token);

      expect(res.status).toBe(400);
    });

    it("rejects cancelling a booking that is already cancelled with 409", async () => {
      const { token } = await createUserWithToken("user");
      const event = await createEvent({ totalSeats: 10, seatsAvailable: 10 });
      const booking = await createBooking({
        userId: userIdOf(token),
        eventId: event.id,
        tickets: 2,
        status: "cancelled",
      });

      const res = await cancel(booking.id, token);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it("rejects cancelling after the event has started with 409", async () => {
      const { token } = await createUserWithToken("user");
      const event = await createEvent({
        startsAt: daysFromNow(-1),
        totalSeats: 10,
        seatsAvailable: 8,
      });
      const booking = await createBooking({
        userId: userIdOf(token),
        eventId: event.id,
        tickets: 2,
      });

      const res = await cancel(booking.id, token);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already started/i);
      expect(await statusOf(booking.id)).toBe("confirmed");
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it("returns the seats only once when cancelled twice at the same time", async () => {
      const { token } = await createUserWithToken("user");
      const event = await createEvent({ totalSeats: 10, seatsAvailable: 7 });
      const booking = await createBooking({
        userId: userIdOf(token),
        eventId: event.id,
        tickets: 3,
      });

      const results = await Promise.all([
        cancel(booking.id, token),
        cancel(booking.id, token),
      ]);

      const statuses = results.map((result) => result.status).sort();
      expect(statuses).toEqual([200, 409]);
      expect(await seatsLeft(event.id)).toBe(10);
    });
  });
});
