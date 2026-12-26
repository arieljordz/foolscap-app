import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app, as, useDatabase, type Client } from "./helpers.js";

useDatabase();

let maya: Client;
let jonas: Client;
let priya: Client;
beforeAll(async () => {
  [maya, jonas, priya] = await Promise.all([as("maya"), as("jonas"), as("priya")]);
});

let id: string;
beforeEach(async () => {
  id = (await maya.create({ title: "Plan", content: "<p>Draft</p>" })).body.id;
});

describe("access", () => {
  it("turns away requests without a valid token", async () => {
    expect((await request(app).get("/api/documents")).status).toBe(401);
    const bad = await request(app).get(`/api/documents/${id}`).set("Authorization", "Bearer nope");
    expect(bad.status).toBe(401);
  });

  it("hides a document from everyone but its owner until it is shared", async () => {
    expect((await jonas.open(id)).status).toBe(404);
    expect((await jonas.rename(id, "Mine now")).status).toBe(404);
    expect((await jonas.list()).body.documents.map((d: { id: string }) => d.id)).not.toContain(id);
  });

  it("lets an editor read and change the document, but not share or delete it", async () => {
    expect((await maya.share(id, "jonas@foolscap.test", "editor")).status).toBe(200);

    expect((await jonas.open(id)).body).toMatchObject({ role: "editor", owner: { id: "maya" } });
    expect((await jonas.save(id, "<p>Edited</p>", 1)).status).toBe(200);
    expect((await maya.open(id)).body.content).toBe("<p>Edited</p>");

    expect((await jonas.share(id, "priya@foolscap.test", "editor")).status).toBe(403);
    expect((await jonas.unshare(id, "jonas")).status).toBe(403);
    expect((await jonas.remove(id)).status).toBe(403);
  });

  it("lets a viewer read but not change the document", async () => {
    await maya.share(id, "priya@foolscap.test", "viewer");

    expect((await priya.open(id)).body).toMatchObject({ role: "viewer", content: "<p>Draft</p>" });
    expect((await priya.rename(id, "Renamed")).status).toBe(403);
    expect((await priya.save(id, "<p>x</p>", 1)).status).toBe(403);
    expect((await maya.open(id)).body).toMatchObject({ title: "Plan", content: "<p>Draft</p>" });
  });
});

describe("sharing", () => {
  it("separates owned from shared documents in the list", async () => {
    await maya.share(id, "jonas@foolscap.test", "viewer");
    const find = async (client: Client) =>
      (await client.list()).body.documents.find((d: { id: string }) => d.id === id);

    expect(await find(maya)).toMatchObject({ role: "owner", collaboratorCount: 1, excerpt: "Draft" });
    expect(await find(jonas)).toMatchObject({ role: "viewer", owner: { name: "Maya Okafor" } });
  });

  it("changes a role in place, and removes access", async () => {
    await maya.share(id, "jonas@foolscap.test", "viewer");
    const changed = await maya.share(id, "Jonas@Foolscap.test", "editor");
    expect(changed.body.collaborators).toMatchObject([{ id: "jonas", role: "editor" }]);

    expect((await maya.unshare(id, "jonas")).body.collaborators).toEqual([]);
    expect((await jonas.open(id)).status).toBe(404);
  });

  it("adds a person once when two shares arrive together", async () => {
    await Promise.all([
      maya.share(id, "jonas@foolscap.test", "editor"),
      maya.share(id, "jonas@foolscap.test", "editor"),
    ]);
    expect((await maya.open(id)).body.collaborators).toHaveLength(1);
  });

  it("rejects unknown people, the owner, and invalid roles", async () => {
    expect((await maya.share(id, "nobody@foolscap.test", "editor")).status).toBe(404);
    expect((await maya.share(id, "maya@foolscap.test", "editor")).status).toBe(400);
    expect((await maya.share(id, "jonas@foolscap.test", "owner")).status).toBe(400);
    expect((await maya.share(id, "not-an-email", "editor")).status).toBe(400);
  });

  it("deletes the document for everyone", async () => {
    await maya.share(id, "jonas@foolscap.test", "editor");
    expect((await maya.remove(id)).status).toBe(204);
    expect((await maya.open(id)).status).toBe(404);
    expect((await jonas.open(id)).status).toBe(404);
  });
});

describe("saving", () => {
  it("keeps formatting through a save and reopen", async () => {
    const content =
      "<h2>Title</h2><p><strong>b</strong> <em>i</em> <u>u</u></p><ul><li><p>one</p></li></ul><ol><li><p>two</p></li></ol>";
    expect((await maya.save(id, content, 1)).body.version).toBe(2);
    expect((await maya.open(id)).body).toMatchObject({ content, version: 2 });
  });

  it("refuses a save based on an old version instead of overwriting", async () => {
    await maya.share(id, "jonas@foolscap.test", "editor");
    const [a, b] = await Promise.all([
      maya.save(id, "<p>Maya</p>", 1),
      jonas.save(id, "<p>Jonas</p>", 1),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const winner = a.status === 200 ? "Maya" : "Jonas";
    expect((await maya.open(id)).body.content).toBe(`<p>${winner}</p>`);
  });

  it("does not treat a rename as a conflicting edit", async () => {
    await maya.rename(id, "  New name ");
    expect((await maya.save(id, "<p>x</p>", 1)).status).toBe(200);
    expect((await maya.open(id)).body.title).toBe("New name");
  });

  it("validates titles and requires a version", async () => {
    expect((await maya.rename(id, "   ")).body.title).toBe("Untitled document");
    const tooLong = await maya.rename(id, "x".repeat(201));
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error).toContain("200 characters");
    expect((await maya.save(id, "<p>x</p>", undefined as never)).status).toBe(400);
  });

  it("explains when a document is too long", async () => {
    for (const length of [1_000_001, 6_000_000]) {
      const result = await maya.save(id, "x".repeat(length), 1);
      expect(result.status).toBeGreaterThanOrEqual(400);
      expect(result.body.error).toContain("too long");
    }
  });

  it("strips scripts, event handlers and unsafe links", async () => {
    await maya.save(
      id,
      '<p onclick="steal()">Hi<script>steal()</script><img src=x onerror="steal()"><a href="javascript:steal()">link</a></p>',
      1,
    );
    const { content } = (await maya.open(id)).body;
    expect(content).not.toMatch(/steal|script|onclick|<img/);
    expect(content).toContain("Hi");
  });
});
