import express, { Express } from "express";
import { errorHandler } from "./middleware/error.middleware";
import { AuthController } from "./controllers/auth.controller";
import { MongoUserRepository } from "./repositories/user.repository";
import { createAuthRouter } from "./routes/auth.routes";
import { AuthService } from "./services/auth.service";
/**
  Builds the Express application.
  Kept separate from server.ts so tests can use the app
  without starting a real HTTP server.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  const authService = new AuthService(new MongoUserRepository());
  app.use("/api/auth", createAuthRouter(new AuthController(authService)));
  app.use(errorHandler);

  return app;
}
