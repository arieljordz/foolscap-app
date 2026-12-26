// Values already in the environment win over server/.env.
if (process.env.NODE_ENV !== "test") {
  try {
    process.loadEnvFile();
  } catch {
    // No .env file: fine, every setting has a development default.
  }
}

const isProduction = process.env.NODE_ENV === "production";

/** Missing settings stop a production server at startup, not at first use. */
function requiredInProduction(name: string, developmentDefault: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`${name} must be set in production.`);
  return developmentDefault;
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  /** Empty in development means "find a MongoDB on this computer". */
  mongoUri: requiredInProduction("MONGODB_URI", ""),
  tokenSecret: requiredInProduction("TOKEN_SECRET", "local-development-only"),
  /** The only site allowed to call the API. Empty allows any. */
  clientUrl: process.env.CLIENT_URL?.replace(/\/+$/, "") ?? "",
};
