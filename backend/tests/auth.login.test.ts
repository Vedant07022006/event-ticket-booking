import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";
import { connectTestDb, clearTestDb, disconnectTestDb } from "./helpers/db";

describe("POST /api/auth/login", () => {
  const app = createApp();
  const credentials = { email: "asha@example.com", password: "Password123" };

  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  // Every test starts with one registered user.
  beforeEach(async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Asha", ...credentials });
  });

  it("logs in with correct credentials and returns a token", async () => {
    const res = await request(app).post("/api/auth/login").send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(credentials.email);
    expect(res.body.user.passwordHash).toBeUndefined();

    const payload = jwt.verify(
      res.body.token,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe("user");
  });

  it("rejects a wrong password with 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ ...credentials, password: "WrongPassword1" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid email or password");
  });

  it("rejects an unknown email with the same 401 message", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "Password123" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid email or password");
  });

  it.each([
    ["a missing email", { password: "Password123" }],
    ["a missing password", { email: "asha@example.com" }],
  ])("rejects %s with 400", async (_label, body) => {
    const res = await request(app).post("/api/auth/login").send(body);

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe("string");
  });
});
