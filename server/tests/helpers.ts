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

/** The documents API as one user. */
export async function as(userId: string) {
  const headers = await signIn(userId);
  const send = (method: "get" | "post" | "put" | "patch" | "delete", path = "", body?: object) =>
    request(app)[method](`/api/documents${path}`).set(headers).send(body);
  return {
    list: () => send("get"),
    create: (body: object = {}) => send("post", "", body),
    open: (id: string) => send("get", `/${id}`),
    rename: (id: string, title: string) => send("patch", `/${id}`, { title }),
    save: (id: string, content: string, baseVersion: number) =>
      send("patch", `/${id}`, { content, baseVersion }),
    remove: (id: string) => send("delete", `/${id}`),
    share: (id: string, email: string, role: string) => send("put", `/${id}/shares`, { email, role }),
    upload: (name: string, data: Buffer) =>
      request(app).post("/api/documents/import").set(headers).attach("file", data, name),
    unshare: (id: string, person: string) => send("delete", `/${id}/shares/${person}`),
  };
}

export type Client = Awaited<ReturnType<typeof as>>;
