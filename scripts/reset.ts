import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../lib/db/client";
import { clearAll, holdsOnlyDemoData, seedDemo } from "../lib/demo/seed";
import { env } from "../lib/env";
import { prepareEnv } from "./env";

prepareEnv();
if (!env.demoMode) {
  console.error("Reset works only when DEMO_MODE=true in .env. Nothing was changed.");
  process.exit(1);
}
const db = await getDb();
if (!(await holdsOnlyDemoData(db))) {
  await closeDb();
  console.error("This database has logins that the demo did not create. Nothing was changed.");
  process.exit(1);
}
await clearAll(db);
fs.rmSync(path.join(env.dataDir, "files"), { recursive: true, force: true });
await seedDemo(db);
await closeDb();
console.log("Demo data was reset. Start the app with: npm run demo");
