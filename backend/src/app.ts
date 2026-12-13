import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { AuthController } from "./controllers/auth.controller";
import { BookingController } from "./controllers/booking.controller";
import { EventController } from "./controllers/event.controller";
import { errorHandler } from "./middleware/error.middleware";
import { MongoBookingRepository } from "./repositories/booking.repository";
import { MongoEventRepository } from "./repositories/event.repository";
import { MongoUserRepository } from "./repositories/user.repository";
import { createAuthRouter } from "./routes/auth.routes";
import { createBookingRouter } from "./routes/booking.routes";
import { createEventRouter } from "./routes/event.routes";
import { AuthService } from "./services/auth.service";
import { BookingService } from "./services/booking.service";
import { EventService } from "./services/event.service";

/**
 * Builds the Express application.
 * Kept separate from server.ts so tests can use the app
 * without starting a real HTTP server.
 */
export function createApp(): Express {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    }),
  );
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  const authService = new AuthService(new MongoUserRepository());
  app.use("/api/auth", createAuthRouter(new AuthController(authService)));

  const eventService = new EventService(new MongoEventRepository());
  app.use("/api/events", createEventRouter(new EventController(eventService)));

  const bookingService = new BookingService(new MongoBookingRepository());
  app.use("/api", createBookingRouter(new BookingController(bookingService)));

  app.use(errorHandler);

  return app;
}
