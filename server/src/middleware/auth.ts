import type { RequestHandler, Response } from "express";
import { UserModel } from "../models/User.js";
import { readToken } from "../services/tokens.js";
import { ApiError } from "./errors.js";

/** Requires "Authorization: Bearer <token>" from a user who still exists. */
export const requireUser: RequestHandler = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const userId = token ? readToken(token) : null;
  if (!userId || !(await UserModel.exists({ _id: userId }))) {
    throw new ApiError(401, "Your session has ended. Sign in again.");
  }
  res.locals.userId = userId;
  next();
};

/** The signed-in user's id, on any route behind requireUser. */
export const currentUserId = (res: Response) => res.locals.userId as string;
