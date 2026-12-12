import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

/** Describes every environment variable the app needs, with validation. */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(4000),
  MONGO_URI: z
    .string()
    .default(
      "mongodb://localhost:27017/tickets?replicaSet=rs0&directConnection=true",
    ),
  JWT_SECRET: z.string().min(8, "JWT_SECRET must be at least 8 characters"),
  JWT_EXPIRES_IN: z.string().default("1d"),
});

/** Parsed and validated settings. Throws a clear error if one is invalid. */
export const env = envSchema.parse(process.env);
