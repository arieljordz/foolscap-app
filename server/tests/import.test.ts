import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES } from "../src/limits.js";
import { as, useDatabase, type Client } from "./helpers.js";

useDatabase();

let maya: Client;
beforeAll(async () => {
  maya = await as("maya");
});

const sample = (name: string) => readFileSync(new URL(`../../samples/${name}`, import.meta.url));

async function importAndOpen(name: string, data: Buffer) {
  const { status, body } = await maya.upload(name, data);
  expect(status).toBe(201);
  return (await maya.open(body.id)).body;
}

describe("importing files", () => {
  it("converts Markdown", async () => {
    const doc = await importAndOpen("team-update.md", sample("team-update.md"));
    expect(doc).toMatchObject({ title: "team-update", role: "owner" });
    for (const part of ["<h1>Team update</h1>", "<strong>finished", "<em>sharing</em>", "<ol>", "<ul>", "<blockquote>"]) {
      expect(doc.content).toContain(part);
    }
  });

  it("converts Word files, including underline", async () => {
    const { content } = await importAndOpen("project-brief.docx", sample("project-brief.docx"));
    for (const part of [
      "<h1>Project brief</h1>", "<strong>bold</strong>", "<em>italic</em>", "<u>underlined</u>",
      "<ul><li>First point</li><li>Second point</li></ul>",
    ]) {
      expect(content).toContain(part);
    }
  });

  it("keeps plain text literal, with its paragraphs and line breaks", async () => {
    const { content } = await importAndOpen("a.TXT", Buffer.from("One\r\nTwo\r\n\r\n<b>not bold</b> & more"));
    expect(content).toBe("<p>One<br />Two</p><p>&lt;b&gt;not bold&lt;/b&gt; &amp; more</p>");
  });

  it("removes scripts from imported Markdown", async () => {
    const { content } = await importAndOpen("a.md", Buffer.from("Hi <script>steal()</script> [x](javascript:steal())"));
    expect(content).not.toMatch(/script|steal/);
  });

  it("keeps accents in the file name", async () => {
    expect((await importAndOpen("résumé 日本.txt", Buffer.from("Hello"))).title).toBe("résumé 日本");
  });

  it.each([
    ["an unsupported type", "photo.png", Buffer.from("x"), 415],
    ["a file with no extension", "notes", Buffer.from("x"), 415],
    ["an empty file", "a.txt", Buffer.alloc(0), 400],
    ["a file over the limit", "a.txt", Buffer.alloc(MAX_UPLOAD_BYTES + 1, "x"), 413],
    ["binary data named .txt", "a.txt", Buffer.from([0xff, 0x00, 0x81]), 422],
    ["a damaged .docx", "a.docx", Buffer.from("not a zip"), 422],
  ])("rejects %s with a clear message", async (_, name, data, status) => {
    const result = await maya.upload(name, data);
    expect(result.status).toBe(status);
    expect(result.body.error).toMatch(/file/);
  });
});
