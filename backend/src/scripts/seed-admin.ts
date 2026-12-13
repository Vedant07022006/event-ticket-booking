import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { env } from "../config/env";
import { UserModel } from "../models/user.model";

export interface SeedAdminInput {
  name: string;
  email: string;
  password: string;
}

export type SeedAdminStatus = "created" | "promoted" | "already-admin";

export interface SeedAdminResult {
  status: SeedAdminStatus;
  email: string;
}

const SALT_ROUNDS = 10;

/** Creates the first admin account, or promotes an existing user to admin. */
export async function seedAdmin(
  input: SeedAdminInput,
): Promise<SeedAdminResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name) {
    throw new Error("ADMIN_NAME is required");
  }
  if (!email) {
    throw new Error("ADMIN_EMAIL is required");
  }
  if (input.password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  }

  const existing = await UserModel.findOne({ email });
  if (existing) {
    if (existing.role === "admin") {
      return { status: "already-admin", email };
    }
    existing.role = "admin";
    await existing.save();
    return { status: "promoted", email };
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  await UserModel.create({
    name,
    email,
    passwordHash,
    role: "admin",
  });
  return { status: "created", email };
}

async function runCli(): Promise<void> {
  const name = process.env.ADMIN_NAME ?? "Admin";
  const email = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";

  await mongoose.connect(env.MONGODB_URL);
  try {
    const result = await seedAdmin({ name, email, password });
    console.log(`Admin seed (${result.status}): ${result.email}`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error("Failed to seed admin:", err);
    process.exit(1);
  });
}
