import { UNTITLED } from "../limits.js";
import { ApiError } from "../middleware/errors.js";
import { DocumentModel, type DocumentRecord } from "../models/Document.js";
import { toUser, UserModel } from "../models/User.js";
import type { DocumentDetail, DocumentSummary, Role, ShareRole, User } from "../types.js";
import { cleanHtml, excerptOf } from "./sanitize.js";

/**
 * Every document rule lives here. Callers pass the acting user's id, and each
 * function checks that user's role before it reads or changes anything.
 */

const ANYONE: Role[] = ["owner", "editor", "viewer"];
const EDITORS: Role[] = ["owner", "editor"];
const OWNER: Role[] = ["owner"];

const roleOf = (
  doc: Pick<DocumentRecord, "ownerId" | "shares">,
  userId: string,
): Role | undefined =>
  doc.ownerId === userId ? "owner" : doc.shares.find((s) => s.userId === userId)?.role;

async function requireRole(documentId: string, userId: string, allowed: Role[]) {
  const doc = await DocumentModel.findById(documentId).lean();
  const role = doc && roleOf(doc, userId);

  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!role) throw new ApiError(404, "This document doesn't exist, or you don't have access to it.");
  if (!allowed.includes(role)) {
    throw new ApiError(
      403,
      allowed.includes("editor")
        ? "You have view-only access to this document."
        : "Only the owner of this document can do that.",
    );
  }
  return { doc, role };
}

async function usersById(ids: string[]): Promise<Map<string, User>> {
  const users = await UserModel.find({ _id: { $in: ids } }).lean();
  return new Map(users.map((user) => [user._id, toUser(user)]));
}

export async function listDocuments(userId: string): Promise<DocumentSummary[]> {
  type Row = Omit<DocumentRecord, "content" | "version"> & { start: string };
  const rows = await DocumentModel.aggregate<Row>([
    { $match: { $or: [{ ownerId: userId }, { "shares.userId": userId }] } },
    { $sort: { updatedAt: -1 } },
    {
      $project: {
        ownerId: 1,
        title: 1,
        updatedAt: 1,
        shares: 1,
        start: { $substrCP: ["$content", 0, 1000] }, // enough for an excerpt
      },
    },
  ]);
  const people = await usersById(rows.map((row) => row.ownerId));
  return rows.map((row) => ({
    id: row._id,
    title: row.title,
    excerpt: excerptOf(row.start),
    updatedAt: row.updatedAt.toISOString(),
    role: roleOf(row, userId)!,
    owner: people.get(row.ownerId)!,
    collaboratorCount: row.shares.length,
  }));
}

export async function createDocument(
  userId: string,
  input: { title?: string; content?: string } = {},
): Promise<{ id: string }> {
  const doc = await DocumentModel.create({
    ownerId: userId,
    title: input.title?.trim() || UNTITLED,
    content: cleanHtml(input.content ?? ""),
  });
  return { id: doc._id };
}

export async function getDocument(documentId: string, userId: string): Promise<DocumentDetail> {
  const { doc, role } = await requireRole(documentId, userId, ANYONE);
  const people = await usersById([doc.ownerId, ...doc.shares.map((s) => s.userId)]);
  return {
    id: doc._id,
    title: doc.title,
    content: doc.content,
    version: doc.version,
    updatedAt: doc.updatedAt.toISOString(),
    role,
    owner: people.get(doc.ownerId)!,
    collaborators: doc.shares
      .map((share) => ({ ...people.get(share.userId)!, role: share.role }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function renameDocument(documentId: string, userId: string, title: string) {
  await requireRole(documentId, userId, EDITORS);
  const saved = title.trim() || UNTITLED;
  await DocumentModel.updateOne({ _id: documentId }, { title: saved, updatedAt: new Date() });
  return { title: saved };
}

/**
 * Saves only if nobody else has saved since `baseVersion`. MongoDB checks the
 * version and writes in one atomic step, so two simultaneous saves can't both
 * succeed.
 */
export async function saveContent(
  documentId: string,
  userId: string,
  content: string,
  baseVersion: number,
) {
  await requireRole(documentId, userId, EDITORS);
  const result = await DocumentModel.updateOne(
    { _id: documentId, version: baseVersion },
    { $set: { content: cleanHtml(content), updatedAt: new Date() }, $inc: { version: 1 } },
  );
  if (result.matchedCount === 0) {
    throw new ApiError(409, "Someone else changed this document while you were editing.");
  }
  return { version: baseVersion + 1 };
}

export async function deleteDocument(documentId: string, userId: string) {
  await requireRole(documentId, userId, OWNER);
  await DocumentModel.deleteOne({ _id: documentId });
}

/** Grants access, or changes the role of someone who already has it. */
export async function shareDocument(
  documentId: string,
  userId: string,
  email: string,
  role: ShareRole,
) {
  await requireRole(documentId, userId, OWNER);
  const person = await UserModel.findOne({ email: email.toLowerCase() }).lean();
  if (!person) throw new ApiError(404, `No account uses ${email}.`);
  if (person._id === userId) throw new ApiError(400, "You already own this document.");

  const changed = await DocumentModel.updateOne(
    { _id: documentId, "shares.userId": person._id },
    { $set: { "shares.$.role": role } },
  );
  if (changed.matchedCount === 0) {
    // The $ne check keeps a double click from adding the same person twice.
    await DocumentModel.updateOne(
      { _id: documentId, "shares.userId": { $ne: person._id } },
      { $push: { shares: { userId: person._id, role } } },
    );
  }
}

export async function unshareDocument(documentId: string, userId: string, targetId: string) {
  await requireRole(documentId, userId, OWNER);
  await DocumentModel.updateOne({ _id: documentId }, { $pull: { shares: { userId: targetId } } });
}
