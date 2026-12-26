import request from "supertest";
import { afterAll, beforeAll } from "vitest";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { connectDatabase, disconnectDatabase } from "../src/db/connect.js";

export const app = createApp();

export function useDatabase() {
  beforeAll(() => connectDatabase(config.mongoUri));
  afterAll(disconnectDatabase);
}

/** Signs in through the API and returns that user's authorization header. */
export async function signIn(userId: string) {
  const { body } = await request(app).post("/api/auth/login").send({ userId });
  return { Authorization: `Bearer ${body.token}` };
}
