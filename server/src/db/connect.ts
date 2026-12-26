import mongoose from "mongoose";
import { DocumentModel } from "../models/Document.js";
import { UserModel } from "../models/User.js";
import { findLocalMongo } from "./local-mongo.js";
import { seed } from "./seed.js";

const DEFAULT_DATABASE = "foolscap";

/** Connects, builds the indexes, and adds sample data to an empty database. */
export async function connectDatabase(configuredUri: string) {
  const uri = configuredUri || (await findLocalMongo("data/mongodb")).uri;
  // Atlas connection strings usually name no database, which would mean "test".
  const namesDatabase = /^mongodb(\+srv)?:\/\/[^/]+\/[^?]/.test(uri);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    ...(namesDatabase ? {} : { dbName: DEFAULT_DATABASE }),
  });
  await Promise.all([UserModel.init(), DocumentModel.init()]);
  await seed();
}

export const disconnectDatabase = () => mongoose.disconnect();

export const isDatabaseConnected = () =>
  mongoose.connection.readyState === mongoose.ConnectionStates.connected;
