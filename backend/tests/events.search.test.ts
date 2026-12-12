import request from "supertest";
import { createApp } from "../src/app";
import { createUserWithToken } from "./helpers/auth";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent, daysFromNow } from "./helpers/events";

describe("GET /api/events/search", () => {
  const app = createApp();
  let token: string;

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  // Every test starts with a user and five events (one of them in the past).
  beforeEach(async () => {
    ({ token } = await createUserWithToken("user"));
    await createEvent({
      code: "ROCK",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      startsAt: daysFromNow(5),
      price: 500,
    });
    await createEvent({
      code: "JAZZ",
      name: "Jazz Evening",
      venue: "Blue Hall",
      category: "concert",
      startsAt: daysFromNow(10),
      price: 1000,
    });
    await createEvent({
      code: "TECH",
      name: "Tech Summit",
      venue: "City Convention Centre",
      category: "conference",
      startsAt: daysFromNow(20),
      price: 2500,
    });
    await createEvent({
      code: "CUP",
      name: "Cup Final",
      venue: "National Stadium",
      category: "sports",
      startsAt: daysFromNow(30),
      price: 800,
    });
    await createEvent({
      code: "OLD",
      name: "Old Rock Show",
      venue: "City Arena",
      category: "concert",
      startsAt: daysFromNow(-2),
      price: 400,
    });
  });

  const search = (params: Record<string, string> = {}) =>
    request(app)
      .get("/api/events/search")
      .query(params)
      .set("Authorization", `Bearer ${token}`);

  const codes = (res: request.Response): string[] =>
    res.body.events.map((event: { code: string }) => event.code);

  it("rejects a request without a token with 401", async () => {
    const res = await request(app).get("/api/events/search");

    expect(res.status).toBe(401);
  });

  it("returns all upcoming events when there are no filters", async () => {
    const res = await search();

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(["ROCK", "JAZZ", "TECH", "CUP"]);
  });

  it("finds events by part of the name, ignoring case", async () => {
    const res = await search({ name: "rOCk" });

    expect(codes(res)).toEqual(["ROCK"]);
  });

  it("finds events by part of the venue", async () => {
    const res = await search({ venue: "city" });

    expect(codes(res)).toEqual(["ROCK", "TECH"]);
  });

  it("filters by category", async () => {
    const res = await search({ category: "concert" });

    expect(codes(res)).toEqual(["ROCK", "JAZZ"]);
  });

  it("filters by date range", async () => {
    const res = await search({
      from: daysFromNow(8).toISOString(),
      to: daysFromNow(25).toISOString(),
    });

    expect(codes(res)).toEqual(["JAZZ", "TECH"]);
  });

  it("filters by price range, including the boundaries", async () => {
    const res = await search({ minPrice: "800", maxPrice: "1000" });

    expect(codes(res)).toEqual(["JAZZ", "CUP"]);
  });

  it("combines several filters", async () => {
    const res = await search({ category: "concert", maxPrice: "600" });

    expect(codes(res)).toEqual(["ROCK"]);
  });

  it("treats the search text as plain text, not as a pattern", async () => {
    const res = await search({ name: ".*" });

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual([]);
  });

  it.each([
    ["an unknown category", { category: "circus" }],
    ["an invalid start date", { from: "not-a-date" }],
    ["a price that is not a number", { minPrice: "abc" }],
    ["a minimum price above the maximum", { minPrice: "900", maxPrice: "100" }],
  ])("rejects %s with 400", async (_label, params) => {
    const res = await search(params);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
  });
});
