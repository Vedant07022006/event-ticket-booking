import bcrypt from "bcrypt";
import { UserModel } from "../src/models/user.model";
import { seedAdmin } from "../src/scripts/seed-admin";
import { clearTestDb, connectTestDb, disconnectTestDb } from "./helpers/db";

describe("seedAdmin", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("creates a new admin user with a hashed password", async () => {
    const result = await seedAdmin({
      name: "First Admin",
      email: "Admin@Example.com",
      password: "strong-password-123",
    });

    expect(result).toEqual({ status: "created", email: "admin@example.com" });

    const saved = await UserModel.findOne({ email: "admin@example.com" });
    expect(saved?.role).toBe("admin");
    expect(saved?.name).toBe("First Admin");
    expect(
      await bcrypt.compare("strong-password-123", saved!.passwordHash),
    ).toBe(true);
  });

  it("promotes an existing user to admin and is idempotent afterwards", async () => {
    await UserModel.create({
      name: "Regular User",
      email: "user@example.com",
      passwordHash: "hashed",
      role: "user",
    });

    const first = await seedAdmin({
      name: "Regular User",
      email: "user@example.com",
      password: "strong-password-123",
    });
    expect(first).toEqual({ status: "promoted", email: "user@example.com" });

    const second = await seedAdmin({
      name: "Regular User",
      email: "user@example.com",
      password: "strong-password-123",
    });
    expect(second).toEqual({
      status: "already-admin",
      email: "user@example.com",
    });
  });

  it("rejects missing email or short password", async () => {
    await expect(
      seedAdmin({ name: "Admin", email: "", password: "password123" }),
    ).rejects.toThrow("ADMIN_EMAIL is required");

    await expect(
      seedAdmin({ name: "Admin", email: "a@b.com", password: "short" }),
    ).rejects.toThrow("ADMIN_PASSWORD must be at least 8 characters");
  });
});
