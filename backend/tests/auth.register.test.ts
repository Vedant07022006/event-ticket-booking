import request from "supertest";
import { createApp } from "../src/app";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";

describe("POST /api/auth/register", () => {
  const app = createApp();

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("registers a user and does not return the password", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Asha",
      email: "asha@example.com",
      password: "Password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("asha@example.com");
    expect(res.body.user.role).toBe("user");
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.token).toBe("string");
  });

  it("rejects a duplicate email with 409", async () => {
    const payload = {
      name: "Asha",
      email: "asha@example.com",
      password: "Password123",
    };
    await request(app).post("/api/auth/register").send(payload);

    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...payload, name: "Someone Else" });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it.each([
    ["a missing name", { email: "a@example.com", password: "Password123" }],
    [
      "a blank name",
      { name: "  ", email: "a@example.com", password: "Password123" },
    ],
    [
      "an invalid email",
      { name: "Asha", email: "not-an-email", password: "Password123" },
    ],
    [
      "a password shorter than 8 characters",
      { name: "Asha", email: "a@example.com", password: "short" },
    ],
    ["a missing password", { name: "Asha", email: "a@example.com" }],
    [
      "a password that is not text",
      { name: "Asha", email: "a@example.com", password: 12345678 },
    ],
  ])("rejects %s with 400", async (_label, body) => {
    const res = await request(app).post("/api/auth/register").send(body);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
  });
});
