import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import {
  AuthenticatedRequest,
  authenticate,
  requireAdmin,
} from "../src/middleware/auth.middleware";
import { errorHandler } from "../src/middleware/error.middleware";

const secret = process.env.JWT_SECRET!;

/** Signs a token the way the real login does, with optional extra claims. */
function tokenFor(role: "user" | "admin", extra: object = {}): string {
  return jwt.sign({ sub: "user-1", role, ...extra }, secret);
}

/** A small app with one protected route and one admin-only route. */
function buildApp() {
  const app = express();
  app.get("/protected", authenticate, (req: AuthenticatedRequest, res) => {
    res.json({ id: req.user?.id, role: req.user?.role });
  });
  app.get("/admin-only", authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe("authenticate", () => {
  const app = buildApp();

  it("rejects a request without a token with 401", async () => {
    const res = await request(app).get("/protected");

    expect(res.status).toBe(401);
    expect(typeof res.body.error).toBe("string");
  });

  it("rejects a malformed token with 401", async () => {
    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer not-a-real-token");

    expect(res.status).toBe(401);
  });

  it("rejects a token signed with a different secret with 401", async () => {
    const forged = jwt.sign(
      { sub: "user-1", role: "admin" },
      "some-other-secret",
    );

    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it("rejects an expired token with 401", async () => {
    const expired = tokenFor("user", {
      exp: Math.floor(Date.now() / 1000) - 60,
    });

    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

  it("accepts a valid token and exposes the user id and role", async () => {
    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${tokenFor("user")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: "user-1", role: "user" });
  });
});

describe("requireAdmin", () => {
  const app = buildApp();

  it("rejects a request without a token with 401", async () => {
    const res = await request(app).get("/admin-only");

    expect(res.status).toBe(401);
  });

  it("rejects a normal user with 403", async () => {
    const res = await request(app)
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("user")}`);

    expect(res.status).toBe(403);
    expect(typeof res.body.error).toBe("string");
  });

  it("allows an admin", async () => {
    const res = await request(app)
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("admin")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
