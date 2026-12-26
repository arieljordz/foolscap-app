import { mkdirSync } from "node:fs";
import mongoose from "mongoose";

const LOCAL_URI = "mongodb://127.0.0.1:27017";

/**
 * Finds a MongoDB for development and tests, so neither needs any setup: one
 * already running on this computer, or else one downloaded and started here.
 *
 * @param dataPath Where a started server keeps its files. Omit for a temporary one.
 */
export async function findLocalMongo(dataPath?: string) {
  const probe = mongoose.createConnection(LOCAL_URI, { serverSelectionTimeoutMS: 1000 });
  try {
    await probe.asPromise();
    return { uri: LOCAL_URI, stop: async () => {} };
  } catch {
    // Nothing is listening; start one below.
  } finally {
    await probe.close();
  }

  console.log(
    "No MongoDB is running on this computer, so Foolscap is starting its own. " +
      "The first time, this downloads MongoDB and can take several minutes.",
  );
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  if (dataPath) mkdirSync(dataPath, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: { dbPath: dataPath, storageEngine: "wiredTiger" },
  });
  return { uri: server.getUri().replace(/\/$/, ""), stop: async () => void (await server.stop()) };
}
