import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";
import { env } from "../env";
import * as schema from "./schema";

/** One type for the embedded database, a PostgreSQL server, and transactions on either. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
type Handle = { db: Db; close: () => Promise<void> };

const migrationsFolder = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** The embedded database is damaged if two processes open it, so the folder is claimed first. */
function claimFolder(dataDir: string): () => void {
  fs.mkdirSync(dataDir, { recursive: true });
  const lock = path.join(dataDir, "app.lock");
  const pid = fs.existsSync(lock) ? Number(fs.readFileSync(lock, "utf8")) : 0;
  if (pid && pid !== process.pid && isRunning(pid)) {
    throw new Error(
      `TuitionOS is already running (process ${pid}). Stop it first, then try again.`,
    );
  }
  fs.writeFileSync(lock, String(process.pid));
  const release = () => fs.rmSync(lock, { force: true });
  process.once("exit", release);
  return release;
}

export async function openDb(url: string | null, dataDir: string | null): Promise<Handle> {
  if (url) {
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder });
    return { db: db as unknown as Db, close: () => pool.end() };
  }
  const release = dataDir ? claimFolder(dataDir) : () => {};
  const client = await PGlite.create(dataDir ? path.join(dataDir, "db") : "memory://");
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  return {
    db: db as unknown as Db,
    close: async () => {
      await client.close();
      release();
    },
  };
}

const store = globalThis as unknown as { tuitionosDb?: Promise<Handle> };

export async function getDb(): Promise<Db> {
  store.tuitionosDb ??= openDb(env.databaseUrl, env.dataDir).catch((error) => {
    store.tuitionosDb = undefined;
    throw error;
  });
  return (await store.tuitionosDb).db;
}

export async function closeDb(): Promise<void> {
  const handle = await store.tuitionosDb;
  store.tuitionosDb = undefined;
  await handle?.close();
}
