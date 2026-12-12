import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app";
import { EventModel } from "../src/models/event.model";
import { createUserWithToken } from "./helpers/auth";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent } from "./helpers/events";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const unknownId = () => new mongoose.Types.ObjectId().toString();

describe("PUT /api/events/:id", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rejects a request without a token with 401", async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .send({ name: "New" });

    expect(res.status).toBe(401);
  });

  it("rejects a normal user with 403", async () => {
    const { token } = await createUserWithToken("user");
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ name: "New" });

    expect(res.status).toBe(403);
  });

  it("lets an admin update some fields and keeps the rest", async () => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent({
      code: "ROCK",
      name: "Rock Night",
      price: 500,
    });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ name: "Rock Night Reloaded", price: 650 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      code: "ROCK",
      name: "Rock Night Reloaded",
      price: 650,
      venue: "Test Venue",
      seatsAvailable: 100,
    });
    const stored = await EventModel.findById(event.id);
    expect(stored?.name).toBe("Rock Night Reloaded");
  });

  it("allows an event to keep its own code", async () => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent({ code: "ROCK" });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ code: "rock", name: "Renamed" });

    expect(res.status).toBe(200);
    expect(res.body.event.code).toBe("ROCK");
  });

  it("rejects a code that another event already uses with 409", async () => {
    const { token } = await createUserWithToken("admin");
    await createEvent({ code: "TAKEN" });
    const event = await createEvent({ code: "OTHER" });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ code: "TAKEN" });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code already exists/i);
  });

  it("returns 404 for an unknown event", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await request(app)
      .put(`/api/events/${unknownId()}`)
      .set(bearer(token))
      .send({ name: "New" });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it("returns 400 for a malformed event id", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await request(app)
      .put("/api/events/123")
      .set(bearer(token))
      .send({ name: "New" });

    expect(res.status).toBe(400);
  });

  it.each([
    ["a blank name", { name: "  " }],
    ["an unknown category", { category: "circus" }],
    ["a negative price", { price: -5 }],
    ["an invalid date", { startsAt: "not-a-date" }],
    ["no fields at all", {}],
  ])("rejects %s with 400", async (_label, body) => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send(body);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
  });
});

describe("DELETE /api/events/:id", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rejects a request without a token with 401", async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`);

    expect(res.status).toBe(401);
  });

  it("rejects a normal user with 403", async () => {
    const { token } = await createUserWithToken("user");
    const event = await createEvent();

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(bearer(token));

    expect(res.status).toBe(403);
  });

  it("lets an admin delete an event", async () => {
    const { token } = await createUserWithToken("admin");
    const event = await createEvent();

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(bearer(token));

    expect(res.status).toBe(204);
    expect(await EventModel.findById(event.id)).toBeNull();
  });

  it("returns 404 for an unknown event", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await request(app)
      .delete(`/api/events/${unknownId()}`)
      .set(bearer(token));

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/event not found/i);
  });

  it("returns 400 for a malformed event id", async () => {
    const { token } = await createUserWithToken("admin");

    const res = await request(app).delete("/api/events/123").set(bearer(token));

    expect(res.status).toBe(400);
  });
});
