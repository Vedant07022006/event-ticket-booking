import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { EventModel } from "../src/models/event.model";
import { createUserWithToken } from "./helpers/auth";
import { clearTestDb, connectTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent } from "./helpers/events";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const unknownId = () => new mongoose.Types.ObjectId().toString();

describe("POST /api/events/:id/add-seats", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  const addSeats = (id: string, body: unknown, token?: string) => {
    const req = request(app).post(`/api/events/${id}/add-seats`);
    return (token ? req.set(bearer(token)) : req).send(body as object);
  };

  it("rejects a request without a token with 401", async () => {
    const event = await createEvent();

    const res = await addSeats(event.id, { seats: 10 });

    expect(res.status).toBe(401);
  });

  it("rejects a normal user with 403", async () => {
    const { token } = await createUserWithToken("user");
    const event = await createEvent();

    const res = await addSeats(event.id, { seats: 10 }, token);

    expect(res.status).toBe(403);
  });

  it("lets an admin add seats to both the total and the available count", async () => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent({ totalSeats: 100, seatsAvailable: 40 });

    const res = await addSeats(event.id, { seats: 20 }, token);

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      totalSeats: 120,
      seatsAvailable: 60,
    });
    const saved = await EventModel.findById(event.id);
    expect(saved?.totalSeats).toBe(120);
    expect(saved?.seatsAvailable).toBe(60);
  });

  it("does not lose seats when several requests arrive at the same time", async () => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent({ totalSeats: 100, seatsAvailable: 100 });

    const results = await Promise.all(
      Array.from({ length: 5 }, () => addSeats(event.id, { seats: 10 }, token)),
    );

    expect(results.map((result) => result.status)).toEqual([
      200, 200, 200, 200, 200,
    ]);
    const saved = await EventModel.findById(event.id);
    expect(saved?.totalSeats).toBe(150);
    expect(saved?.seatsAvailable).toBe(150);
  });

  it("returns 404 for an unknown event", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await addSeats(unknownId(), { seats: 10 }, token);

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it("returns 400 for a malformed event id", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await addSeats("123", { seats: 10 }, token);

    expect(res.status).toBe(400);
  });

  it.each([
    ["zero seats", { seats: 0 }],
    ["negative seats", { seats: -5 }],
    ["a fractional number of seats", { seats: 2.5 }],
    ["seats given as text", { seats: "10" }],
    ["missing seats", {}],
  ])("rejects %s with 400 and changes nothing", async (_label, body) => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent({ totalSeats: 100, seatsAvailable: 40 });

    const res = await addSeats(event.id, body, token);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
    const saved = await EventModel.findById(event.id);
    expect(saved?.totalSeats).toBe(100);
    expect(saved?.seatsAvailable).toBe(40);
  });
});
