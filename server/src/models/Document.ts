import { randomUUID } from "node:crypto";
import { model, Schema } from "mongoose";
import type { ShareRole } from "../types.js";

export type DocumentRecord = {
  _id: string;
  ownerId: string;
  title: string;
  /** Sanitised HTML. */
  content: string;
  version: number;
  updatedAt: Date;
  /** Everyone but the owner who has access. */
  shares: { userId: string; role: ShareRole }[];
};

const documentSchema = new Schema<DocumentRecord>(
  {
    _id: { type: String, default: () => randomUUID() },
    ownerId: { type: String, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: "" },
    version: { type: Number, default: 1 },
    updatedAt: { type: Date, default: () => new Date() },
    shares: [
      {
        _id: false,
        userId: { type: String, ref: "User", required: true, index: true },
        role: { type: String, enum: ["viewer", "editor"], required: true },
      },
    ],
  },
  { versionKey: false },
);

export const DocumentModel = model("Document", documentSchema);
