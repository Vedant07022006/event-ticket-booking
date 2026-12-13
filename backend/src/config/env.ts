import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const DEFAULT_MONGODB_URL =
  "mongodb://localhost:27017/tickets?replicaSet=rs0&directConnection=true";

/** Describes every environment variable the app needs, with validation. */
const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().default(4000),
    MONGODB_URL: z.string().min(1).optional(),
    MONGO_URI: z.string().min(1).optional(),
    JWT_SECRET: z.string().min(8, "JWT_SECRET must be at least 8 characters"),
    JWT_EXPIRES_IN: z.string().default("1d"),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
  })
  .transform((parsed) => {
    const mongoUrl =
      parsed.MONGODB_URL ?? parsed.MONGO_URI ?? DEFAULT_MONGODB_URL;
    return {
      NODE_ENV: parsed.NODE_ENV,
      PORT: parsed.PORT,
      MONGODB_URL: mongoUrl,
      MONGO_URI: mongoUrl,
      JWT_SECRET: parsed.JWT_SECRET,
      JWT_EXPIRES_IN: parsed.JWT_EXPIRES_IN,
      CORS_ORIGIN: parsed.CORS_ORIGIN,
    };
  });

/** Parsed and validated settings. Throws a clear error if one is invalid. */
export const env = envSchema.parse(process.env);
