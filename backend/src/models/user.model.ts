import { Schema, model } from "mongoose";

/** Roles supported by the system. Admins are created by a seed script, never by registration. */
export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: "user" },
  },
  { timestamps: true },
);

export const UserModel = model("User", userSchema);
