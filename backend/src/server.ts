import mongoose from "mongoose";
import { createApp } from "./app";
import { env } from "./config/env";

async function startServer(): Promise<void> {
  await mongoose.connect(env.MONGODB_URL);
  console.log("Connected to MongoDB");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
