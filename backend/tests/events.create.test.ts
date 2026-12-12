import request from "supertest";
import { createApp } from "../src/app";
import { createUserWithToken } from "./helpers/auth";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";

/** A valid event one week from now. */
function validEvent() {
  return {
    code: "EVT-001",
    name: "Rock Night",
    venue: "City Arena",
    category: "concert",
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    price: 500,
    totalSeats: 100,
  };
}

describe("POST /api/events", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("lets an admin create an event", async () => {
    const { token } = await createUserWithToken("admin");
    const body = validEvent();

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(body);

    expect(res.status).toBe(201);
    expect(typeof res.body.event.id).toBe("string");
    expect(res.body.event).toMatchObject({
      code: body.code,
      name: body.name,
      venue: body.venue,
      category: body.category,
      price: body.price,
      totalSeats: 100,
      seatsAvailable: 100,
    });
    expect(new Date(res.body.event.startsAt).toISOString()).toBe(body.startsAt);
  });

  it("rejects a request without a token with 401", async () => {
    const res = await request(app).post("/api/events").send(validEvent());

    expect(res.status).toBe(401);
  });

  it("rejects a normal user with 403", async () => {
    const { token } = await createUserWithToken("user");

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent());

    expect(res.status).toBe(403);
  });

  it("rejects a duplicate event code with 409", async () => {
    const { token } = await createUserWithToken("admin");
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent());

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...validEvent(), name: "Another Show" });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code already exists/i);
  });

  it.each([
    ["a missing name", { name: undefined }],
    ["a blank code", { code: "  " }],
    ["an unknown category", { category: "circus" }],
    ["an invalid date", { startsAt: "not-a-date" }],
    ["a negative price", { price: -1 }],
    ["zero seats", { totalSeats: 0 }],
    ["a fractional number of seats", { totalSeats: 2.5 }],
  ])("rejects %s with 400", async (_label, change) => {
    const { token } = await createUserWithToken("admin");

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...validEvent(), ...change });

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
  });
});
