import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDatabase, disconnectDatabase } from "./db/connect.js";

// Connect first: a deploy with a bad database setting should fail, not go live.
try {
  await connectDatabase(config.mongoUri);
} catch (error) {
  console.error("Could not connect to MongoDB.", error);
  process.exit(1);
}

const server = createApp().listen(config.port, (error) => {
  if (error) {
    console.error(`Could not listen on port ${config.port}.`, error);
    process.exit(1);
  }
  console.log(`Foolscap server is running at http://localhost:${config.port}`);
});

// Hosts send SIGTERM before replacing the server; finish requests in progress.
process.on("SIGTERM", () => {
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
});
