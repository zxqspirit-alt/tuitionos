import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import { closeDb, getDb } from "../lib/db/client";
import { DEMO_LOGINS, DEMO_PASSWORD } from "../lib/demo/logins";
import { isEmpty, seedDemo } from "../lib/demo/seed";
import { env } from "../lib/env";
import { prepareEnv } from "./env";

prepareEnv();
const db = await getDb();
if (env.demoMode && (await isEmpty(db))) {
  console.log("Adding fictional demo data...");
  await seedDemo(db);
}
await closeDb();

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const run = (args: string[]) =>
  spawn(process.execPath, [next, ...args], {
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1" },
  });

if (!fs.existsSync(".next/BUILD_ID") || process.argv.includes("--build")) {
  console.log("Building the app. This happens on the first run only...");
  const code = await new Promise((resolve) => run(["build"]).on("exit", resolve));
  if (code !== 0) process.exit(1);
}
const { port, hostname } = new URL(env.appUrl);
console.log(`\nOpen ${env.appUrl}`);
if (env.demoMode) {
  for (const l of DEMO_LOGINS) console.log(`  ${l.email}  (${l.note})`);
  console.log(`  Password for all: ${DEMO_PASSWORD}\n`);
}
// The demo listens on this computer only.
const host = hostname === "localhost" ? "127.0.0.1" : hostname;
const server = run(["start", "-p", port || "3000", "-H", host]);
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
