import { closeDb, getDb } from "../lib/db/client";
import { prepareEnv } from "./env";

prepareEnv();
await getDb();
await closeDb();
console.log("Database is up to date.");
