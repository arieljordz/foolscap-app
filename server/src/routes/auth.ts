import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../middleware/errors.js";
import { toUser, UserModel } from "../models/User.js";
import { createToken } from "../services/tokens.js";

export const authRouter = Router();

/** The demo accounts. Public, because the sign-in page lists them. */
authRouter.get("/users", async (_req, res) => {
  const users = await UserModel.find().sort({ name: 1 }).lean();
  res.json({ users: users.map(toUser) });
});

/** Simulated sign-in: choosing a demo account is enough. */
authRouter.post("/login", async (req, res) => {
  const { userId } = z.object({ userId: z.string("Choose an account.") }).parse(req.body ?? {});
  const user = await UserModel.findById(userId).lean();
  if (!user) throw new ApiError(404, "That account doesn't exist.");
  res.json({ token: createToken(user._id), user: toUser(user) });
});
