import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";
import { EventModel } from "../src/models/event.model";
import { createUserWithToken } from "./helpers/auth";
import { createBooking } from "./helpers/bookings";
import { clearTestDb, connectTestDb, disconnectTestDb } from "./helpers/db";
import { createEvent } from "./helpers/events";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const userIdOf = (token: string) =>
  (jwt.decode(token) as jwt.JwtPayload).sub as string;

describe("DELETE /api/events/:id with bookings", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("refuses to delete an event that has confirmed bookings with 409", async () => {
    const { token: adminToken } = await createUserWithToken("admin");
    const { token } = await createUserWithToken("user");
    const event = await createEvent();
    await createBooking({
      userId: userIdOf(token),
      eventId: event.id,
      status: "confirmed",
    });

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(bearer(adminToken));

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/confirmed bookings/i);
    expect(await EventModel.findById(event.id)).not.toBeNull();
  });

  it("deletes an event whose bookings are all cancelled", async () => {
    const { token: adminToken } = await createUserWithToken("admin");
    const { token } = await createUserWithToken("user");
    const event = await createEvent();
    await createBooking({
      userId: userIdOf(token),
      eventId: event.id,
      status: "cancelled",
    });

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set(bearer(adminToken));

    expect(res.status).toBe(204);
    expect(await EventModel.findById(event.id)).toBeNull();
  });
});
