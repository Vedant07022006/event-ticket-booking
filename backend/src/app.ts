import express, { Express } from "express";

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

  return app;
}
