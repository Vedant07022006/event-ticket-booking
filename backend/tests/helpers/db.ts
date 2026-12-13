import os from "os";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

let replSet: MongoMemoryReplSet;

/** Starts an in-memory MongoDB replica set and connects Mongoose to it. */
export async function connectTestDb(): Promise<void> {
  replSet = await MongoMemoryReplSet.create({
    binary: { version: "7.0.14" },
    replSet: { count: 1 },
  });
  // runtimeAdapters works around the Jest dynamic-import issue in driver 7.6+.
  await mongoose.connect(replSet.getUri(), {
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: { os },
  });
  // Make sure unique indexes exist before tests rely on them.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
}

/** Removes all documents between tests so they stay independent. */
export async function clearTestDb(): Promise<void> {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

/** Disconnects and stops the in-memory database. */
export async function disconnectTestDb(): Promise<void> {
  await mongoose.disconnect();
  await replSet.stop();
}
