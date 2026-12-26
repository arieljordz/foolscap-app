import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { isDatabaseConnected } from "./db/connect.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { authRouter } from "./routes/auth.js";
import { documentsRouter } from "./routes/documents.js";

/** The API without a port or database, so tests can use it directly. */
export function createApp() {
  const app = express();
  app.use(helmet());
  // Sign-in uses a header, not cookies, so other sites can't act as the user.
  app.use(cors({ origin: config.clientUrl || "*", maxAge: 86_400 }));
  app.use(express.json({ limit: "5mb" }));

  app.get("/api/health", (_req, res) => {
    const connected = isDatabaseConnected();
    res.status(connected ? 200 : 503).json({ status: connected ? "ok" : "database unavailable" });
  });
  app.use("/api/auth", authRouter);
  app.use("/api/documents", documentsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
