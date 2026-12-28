import path from "node:path";

/** Server configuration. Read at call time so scripts and tests can set it first. */
export const env = {
  get databaseUrl() {
    return process.env.DATABASE_URL || null;
  },
  get dataDir() {
    return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR || ".data");
  },
  get appUrl() {
    return process.env.APP_URL || "http://localhost:3000";
  },
  get demoMode() {
    return process.env.DEMO_MODE === "true";
  },
  get authSecret() {
    const secret = process.env.BETTER_AUTH_SECRET ?? "";
    if (secret.length < 32 || secret.startsWith("replace-with")) {
      throw new Error("Set BETTER_AUTH_SECRET in .env to 32 or more random characters.");
    }
    return secret;
  },
};
