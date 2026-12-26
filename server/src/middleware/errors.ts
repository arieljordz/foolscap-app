import type { ErrorRequestHandler, RequestHandler } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";

/** An expected failure whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = () => {
  throw new ApiError(404, "That API address doesn't exist.");
};

/** Turns every error into JSON. Unexpected ones are logged and kept private. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const { status, message } = describe(error);
  if (status >= 500) console.error(error);
  res.status(status).json({ error: message });
};

function describe(error: unknown): { status: number; message: string } {
  if (error instanceof ApiError) return error;
  if (error instanceof ZodError) return { status: 400, message: error.issues[0].message };
  if (error instanceof MulterError) {
    return error.code === "LIMIT_FILE_SIZE"
      ? { status: 413, message: "That file is larger than 2 MB." }
      : { status: 400, message: "Choose one file to import." };
  }
  switch ((error as { type?: string } | null)?.type) {
    case "entity.parse.failed":
      return { status: 400, message: "The request body must be valid JSON." };
    case "entity.too.large":
      return { status: 413, message: "This document is too long to save. Split it into two documents." };
  }
  return { status: 500, message: "Something went wrong on the server. Try again." };
}
