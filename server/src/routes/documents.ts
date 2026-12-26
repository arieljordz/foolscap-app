import { Router } from "express";
import { z } from "zod";
import { MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH } from "../limits.js";
import { currentUserId, requireUser } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";
import { uploadFile } from "../middleware/upload.js";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  renameDocument,
  saveContent,
  shareDocument,
  unshareDocument,
} from "../services/documents.js";
import { importFile } from "../services/import-file.js";

const title = z
  .string("The title must be text.")
  .max(MAX_TITLE_LENGTH, `Keep the title under ${MAX_TITLE_LENGTH} characters.`);
const content = z
  .string("The content must be text.")
  .max(MAX_CONTENT_LENGTH, "This document is too long to save. Split it into two documents.");

const createSchema = z.object({ title: title.optional(), content: content.optional() });
const renameSchema = z.object({ title });
const saveSchema = z.object({
  content,
  baseVersion: z.number("Say which version this save is based on.").int().positive(),
});
const shareSchema = z.object({
  email: z.email("Enter a valid email address."),
  role: z.enum(["viewer", "editor"], "Choose whether they can view or edit."),
});

export const documentsRouter = Router();
documentsRouter.use(requireUser);

documentsRouter.get("/", async (_req, res) => {
  res.json({ documents: await listDocuments(currentUserId(res)) });
});

documentsRouter.post("/", async (req, res) => {
  const input = createSchema.parse(req.body ?? {});
  res.status(201).json(await createDocument(currentUserId(res), input));
});

/** Turns an uploaded file into a new document. */
documentsRouter.post("/import", uploadFile, async (req, res) => {
  if (!req.file) throw new ApiError(400, "Choose a file to import.");
  const input = await importFile(req.file.originalname, req.file.buffer);
  res.status(201).json(await createDocument(currentUserId(res), input));
});

documentsRouter.get("/:id", async (req, res) => {
  res.json(await getDocument(req.params.id, currentUserId(res)));
});

/** A rename ({ title }) or a content save ({ content, baseVersion }). */
documentsRouter.patch("/:id", async (req, res) => {
  const { id } = req.params;
  const userId = currentUserId(res);
  if (req.body?.title !== undefined) {
    res.json(await renameDocument(id, userId, renameSchema.parse(req.body).title));
  } else {
    const save = saveSchema.parse(req.body ?? {});
    res.json(await saveContent(id, userId, save.content, save.baseVersion));
  }
});

documentsRouter.delete("/:id", async (req, res) => {
  await deleteDocument(req.params.id, currentUserId(res));
  res.status(204).end();
});

/** Shares with someone, or changes the role they already have. */
documentsRouter.put("/:id/shares", async (req, res) => {
  const { id } = req.params;
  const userId = currentUserId(res);
  const { email, role } = shareSchema.parse(req.body ?? {});
  await shareDocument(id, userId, email, role);
  res.json({ collaborators: (await getDocument(id, userId)).collaborators });
});

documentsRouter.delete("/:id/shares/:userId", async (req, res) => {
  const { id, userId: targetId } = req.params;
  const userId = currentUserId(res);
  await unshareDocument(id, userId, targetId);
  res.json({ collaborators: (await getDocument(id, userId)).collaborators });
});
