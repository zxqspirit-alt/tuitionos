import { randomBytes } from "node:crypto";
import fs from "node:fs";

/** Creates .env with a random secret on first run, then loads it. */
export function prepareEnv(): void {
  if (!fs.existsSync(".env")) {
    const example = fs.readFileSync(".env.example", "utf8");
    const secret = randomBytes(32).toString("hex");
    fs.writeFileSync(
      ".env",
      example.replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET=${secret}`),
      { mode: 0o600 },
    );
    console.log("Created .env with a random secret.");
  }
  process.loadEnvFile(".env");
}
