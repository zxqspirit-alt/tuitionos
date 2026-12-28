import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { closeDb, getDb } from "../lib/db/client";
import { DEMO_LOGINS, DEMO_PASSWORD } from "../lib/demo/logins";
import { isEmpty, seedDemo } from "../lib/demo/seed";
import { env } from "../lib/env";
import { prepareEnv } from "./env";
import { freePort, isTuitionOS } from "./port";

prepareEnv();
const address = new URL(env.appUrl);
if (address.hostname === "localhost") {
  const wanted = Number(address.port || "3000");
  address.port = String(await freePort(wanted));
  if (Number(address.port) !== wanted) {
    if (await isTuitionOS(env.appUrl)) {
      console.log(`TuitionOS is already running. Open ${env.appUrl}`);
      console.log("To restart it, press Ctrl+C in the window where it runs, then start it again.");
      process.exit(0);
    }
    console.log(`Another program is using port ${wanted}, so TuitionOS will use ${address.port}.`);
    // The app reads this value, so sign-in works at the new address too.
    process.env.APP_URL = address.origin;
  }
}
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

/** True when there is no build, or a source file changed after it. */
function needsBuild(): boolean {
  if (!fs.existsSync(".next/BUILD_ID")) return true;
  const built = fs.statSync(".next/BUILD_ID").mtimeMs;
  const sources = ["app", "components", "lib"].flatMap((dir) =>
    fs.readdirSync(dir, { recursive: true, withFileTypes: true }),
  );
  const files = sources.filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
  return [...files, "next.config.ts", "package-lock.json"].some(
    (file) => fs.statSync(file).mtimeMs > built,
  );
}
if (needsBuild() || process.argv.includes("--build")) {
  console.log("Building the app. This takes under a minute...");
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
