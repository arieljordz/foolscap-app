import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { findLocalMongo } from "../src/db/local-mongo.js";

/**
 * Runs the tests in a throwaway database on a local MongoDB. This replaces any
 * MONGODB_URI in the environment, so tests can never touch a hosted database.
 */
export default async function setup() {
  const mongo = await findLocalMongo();
  const uri = `${mongo.uri}/foolscap-test-${randomUUID()}`;
  process.env.MONGODB_URI = uri;

  return async () => {
    const connection = await mongoose.createConnection(uri).asPromise();
    await connection.dropDatabase();
    await connection.close();
    await mongo.stop();
  };
}
