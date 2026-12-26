// The server enforces these in server/src/limits.ts. They're repeated here to
// explain them in the interface and to skip uploads that would be refused.
export const MAX_TITLE_LENGTH = 200;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const IMPORT_EXTENSIONS = [".txt", ".md", ".docx"];
