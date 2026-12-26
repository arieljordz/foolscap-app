import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { config } from "../src/config.js";
import { createToken, readToken } from "../src/services/tokens.js";
import { app, useDatabase } from "./helpers.js";

useDatabase();

describe("sign-in", () => {
  it("lists the demo accounts", async () => {
    const { status, body } = await request(app).get("/api/auth/users");
    expect(status).toBe(200);
    expect(body.users.map((u: { id: string }) => u.id)).toEqual(["jonas", "maya", "priya"]);
  });

  it("gives a token for a known account only", async () => {
    const known = await request(app).post("/api/auth/login").send({ userId: "maya" });
    expect(known.body.user).toMatchObject({ id: "maya", name: "Maya Okafor" });
    expect(readToken(known.body.token)).toBe("maya");

    expect((await request(app).post("/api/auth/login").send({ userId: "nobody" })).status).toBe(404);
    expect((await request(app).post("/api/auth/login").send({ userId: { $ne: "" } })).status).toBe(400);
    expect((await request(app).post("/api/auth/login")).status).toBe(400);
  });
});

describe("tokens", () => {
  it("rejects altered, expired, unsigned and foreign tokens", () => {
    const [header, , signature] = createToken("jonas").split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "maya" })).toString("base64url");
    expect(readToken(`${header}.${forged}.${signature}`)).toBeNull();
    expect(readToken(jwt.sign({ sub: "maya" }, config.tokenSecret, { expiresIn: -1 }))).toBeNull();
    expect(readToken(jwt.sign({ sub: "maya" }, "", { algorithm: "none" }))).toBeNull();
    expect(readToken(jwt.sign({ sub: "maya" }, "another-secret"))).toBeNull();
  });
});

describe("the API", () => {
  it("reports its health", async () => {
    expect((await request(app).get("/api/health")).body).toEqual({ status: "ok" });
  });

  it("answers unknown addresses and broken JSON with JSON errors", async () => {
    const missing = await request(app).get("/api/nothing");
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBeTruthy();

    const broken = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{oops");
    expect(broken.status).toBe(400);
    expect(broken.body.error).toContain("valid JSON");
  });
});
