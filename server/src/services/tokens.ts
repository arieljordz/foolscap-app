import jwt from "jsonwebtoken";
import { config } from "../config.js";

export const createToken = (userId: string) =>
  jwt.sign({}, config.tokenSecret, { subject: userId, expiresIn: "7d", algorithm: "HS256" });

/** The user id in a valid token, or null if it was altered or has expired. */
export function readToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, config.tokenSecret, { algorithms: ["HS256"] });
    return typeof payload === "object" ? (payload.sub ?? null) : null;
  } catch {
    return null;
  }
}
