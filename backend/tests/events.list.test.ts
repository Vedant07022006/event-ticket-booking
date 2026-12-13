import request from "supertest";
import { createApp } from "../src/app";
import { createUserWithToken } from "./helpers/auth";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent, daysFromNow } from "./helpers/events";

describe("GET /api/events", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rejects a request without a token with 401", async () => {
    const res = await request(app).get("/api/events");

    expect(res.status).toBe(401);
  });

  it("returns upcoming events ordered by start date for a normal user", async () => {
    const { token } = await createUserWithToken("user");
    await createEvent({ code: "LATER", startsAt: daysFromNow(10) });
    await createEvent({ code: "SOONER", startsAt: daysFromNow(2) });

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    const codes = res.body.events.map((event: { code: string }) => event.code);
    expect(codes).toEqual(["SOONER", "LATER"]);
  });

  it("returns the details of each event", async () => {
    const { token } = await createUserWithToken("user");
    await createEvent({ code: "DETAIL", name: "Jazz Evening", price: 750 });

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    expect(res.body.events[0]).toMatchObject({
      code: "DETAIL",
      name: "Jazz Evening",
      venue: "Test Venue",
      category: "concert",
      price: 750,
      totalSeats: 100,
      seatsAvailable: 100,
    });
    expect(typeof res.body.events[0].id).toBe("string");
  });

  it("does not return events that have already started", async () => {
    const { token } = await createUserWithToken("user");
    await createEvent({ code: "PAST", startsAt: daysFromNow(-1) });
    await createEvent({ code: "FUTURE", startsAt: daysFromNow(3) });

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    const codes = res.body.events.map((event: { code: string }) => event.code);
    expect(codes).toEqual(["FUTURE"]);
  });

  it("returns an empty list when there are no upcoming events", async () => {
    const { token } = await createUserWithToken("user");

    const res = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });
});
