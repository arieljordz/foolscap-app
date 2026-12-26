// The shapes the API returns. This file mirrors server/src/types.ts.

export type Role = "owner" | "editor" | "viewer";
export type ShareRole = Exclude<Role, "owner">;

export type User = { id: string; name: string; email: string };

export type Collaborator = User & { role: ShareRole };

export type DocumentSummary = {
  id: string;
  title: string;
  excerpt: string;
  updatedAt: string;
  role: Role;
  owner: User;
  collaboratorCount: number;
};

export type DocumentDetail = {
  id: string;
  title: string;
  /** Sanitised HTML. */
  content: string;
  /** Increments on every content save; used to detect conflicting edits. */
  version: number;
  updatedAt: string;
  role: Role;
  owner: User;
  collaborators: Collaborator[];
};
