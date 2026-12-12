import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { EventModel } from "../src/models/event.model";
import { createUserWithToken } from "./helpers/auth";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent, daysFromNow } from "./helpers/events";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const bookingsCollection = () => mongoose.connection.collection("bookings");
const seatsLeft = async (eventId: string) =>
  (await EventModel.findById(eventId))?.seatsAvailable;

describe("POST /api/events/:id/book", () => {
  const app = createApp();
  let token: string;
  let userId: string;

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  beforeEach(async () => {
    const created = await createUserWithToken("user");
    token = created.token;
    userId = created.user.id;
  });

  const book = (
    eventId: string,
    body: unknown,
    authToken: string | null = token,
  ) => {
    const req = request(app).post(`/api/events/${eventId}/book`);
    return (authToken ? req.set(bearer(authToken)) : req).send(body as object);
  };

  it("rejects a request without a token with 401", async () => {
    const event = await createEvent();

    const res = await book(event.id, { tickets: 1 }, null);

    expect(res.status).toBe(401);
  });

  it("books tickets, stores the booking and reduces the seats", async () => {
    const event = await createEvent({
      price: 500,
      totalSeats: 10,
      seatsAvailable: 10,
    });

    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      eventId: event.id,
      userId,
      tickets: 2,
      totalPrice: 1000,
      status: "confirmed",
    });
    expect(typeof res.body.booking.id).toBe("string");
    expect(Number.isNaN(Date.parse(res.body.booking.bookedAt))).toBe(false);
    expect(await seatsLeft(event.id)).toBe(8);
    expect(await bookingsCollection().countDocuments()).toBe(1);
  });

  it("allows booking exactly the seats that are left", async () => {
    const event = await createEvent({ totalSeats: 3, seatsAvailable: 3 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsLeft(event.id)).toBe(0);
  });

  it("rejects more tickets than seats available with 409 and changes nothing", async () => {
    const event = await createEvent({ totalSeats: 5, seatsAvailable: 2 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/not enough seats/i);
    expect(await seatsLeft(event.id)).toBe(2);
    expect(await bookingsCollection().countDocuments()).toBe(0);
  });

  it("rejects a sold-out event with 409", async () => {
    const event = await createEvent({ totalSeats: 5, seatsAvailable: 0 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/not enough seats/i);
  });

  it.each([
    ["zero tickets", { tickets: 0 }],
    ["a negative number of tickets", { tickets: -1 }],
    ["a fractional number of tickets", { tickets: 2.5 }],
    ["tickets sent as text", { tickets: "2" }],
    ["tickets set to null", { tickets: null }],
    ["a missing ticket count", {}],
  ])("rejects %s with 400 and changes nothing", async (_label, body) => {
    const event = await createEvent({ totalSeats: 10, seatsAvailable: 10 });

    const res = await book(event.id, body);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
    expect(await seatsLeft(event.id)).toBe(10);
    expect(await bookingsCollection().countDocuments()).toBe(0);
  });

  it("rejects an event that has already started with 409", async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1) });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsLeft(event.id)).toBe(100);
    expect(await bookingsCollection().countDocuments()).toBe(0);
  });

  it("returns 404 for an unknown event", async () => {
    const res = await book(new mongoose.Types.ObjectId().toString(), {
      tickets: 1,
    });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it("returns 400 for a malformed event id", async () => {
    const res = await book("123", { tickets: 1 });

    expect(res.status).toBe(400);
  });

  it("never oversells when many requests arrive at the same time", async () => {
    const event = await createEvent({ totalSeats: 5, seatsAvailable: 5 });

    const results = await Promise.all(
      Array.from({ length: 10 }, () => book(event.id, { tickets: 1 })),
    );

    const statuses = results.map((result) => result.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 409)).toHaveLength(5);
    expect(await seatsLeft(event.id)).toBe(0);
    expect(await bookingsCollection().countDocuments()).toBe(5);
  });
});
