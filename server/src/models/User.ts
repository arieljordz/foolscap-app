import { model, Schema } from "mongoose";
import type { User } from "../types.js";

export type UserRecord = { _id: string; name: string; email: string };

const userSchema = new Schema<UserRecord>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { versionKey: false },
);

export const UserModel = model("User", userSchema);

export const toUser = ({ _id, name, email }: UserRecord): User => ({ id: _id, name, email });
