import { extname } from "node:path";
import mammoth from "mammoth";
import { marked } from "marked";
import { IMPORT_EXTENSIONS, MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH } from "../limits.js";
import { ApiError } from "../middleware/errors.js";
import { cleanHtml } from "./sanitize.js";

/** Converts an uploaded file into a title and editor-ready HTML. */
export async function importFile(name: string, data: Buffer) {
  const suffix = extname(name);
  const extension = suffix.toLowerCase();
  if (!IMPORT_EXTENSIONS.includes(extension)) {
    throw new ApiError(415, "That file type isn't supported. Choose a .txt, .md or .docx file.");
  }
  if (data.length === 0) throw new ApiError(400, "That file is empty.");

  const content = cleanHtml(await toHtml(extension, data));
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new ApiError(413, "That file has too much text for one document.");
  }
  return { title: name.slice(0, -suffix.length).slice(0, MAX_TITLE_LENGTH), content };
}

async function toHtml(extension: string, data: Buffer): Promise<string> {
  if (extension === ".docx") return docxToHtml(data);
  const text = decodeText(data);
  return extension === ".md" ? await marked.parse(text) : textToHtml(text);
}

async function docxToHtml(buffer: Buffer): Promise<string> {
  try {
    // Word underline is dropped by default because it can look like a link.
    return (await mammoth.convertToHtml({ buffer }, { styleMap: ["u => u"] })).value;
  } catch {
    throw new ApiError(422, "That .docx file couldn't be read. It may be damaged or password-protected.");
  }
}

function decodeText(data: Buffer): string {
  const utf16 = data[0] === 0xff && data[1] === 0xfe; // Notepad's "Unicode"
  try {
    const text = new TextDecoder(utf16 ? "utf-16le" : "utf-8", { fatal: true }).decode(data);
    if (!text.includes("\0")) return text;
  } catch {
    // Not valid text in that encoding; reported below.
  }
  throw new ApiError(422, "That file isn't readable text. Save it as UTF-8 and try again.");
}

function textToHtml(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .filter((block) => block.trim())
    .map((block) => `<p>${block.trim().replace(/\n/g, "<br>")}</p>`)
    .join("");
}
