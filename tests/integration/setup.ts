import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import pg from "pg";
import type { Ctx } from "@/lib/auth/permissions";
import { openDb } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { seedDemo } from "@/lib/demo/seed";

/**
 * A fresh seeded database for one test file: embedded by default, or a throwaway database on the
 * PostgreSQL server in TEST_DATABASE_URL.
 */
export async function demoDatabase() {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "tuitionos-test-"));
  const server = process.env.TEST_DATABASE_URL;
  const name = `tuitionos_test_${process.pid}_${Date.now()}`;
  const admin = async (sql: string) => {
    const client = new pg.Client({ connectionString: server });
    await client.connect();
    await client.query(sql);
    await client.end();
  };
  let url: string | null = null;
  if (server) {
    await admin(`create database ${name}`);
    const u = new URL(server);
    u.pathname = `/${name}`;
    url = u.href;
  }
  const { db, close } = await openDb(url, null);
  await seedDemo(db);
  const as = async (email: string): Promise<Ctx> => {
    const [row] = await db
      .select({ userId: s.user.id, orgId: s.membership.orgId, role: s.membership.role })
      .from(s.user)
      .innerJoin(s.membership, eq(s.membership.userId, s.user.id))
      .where(eq(s.user.email, email));
    return { db, ...row! };
  };
  return {
    db,
    owner: await as("owner@maple.example"),
    teacher: await as("teacher@maple.example"),
    reviewer: await as("reviewer@maple.example"),
    second: await as("teacher2@maple.example"),
    other: await as("owner@banyan.example"),
    close: async () => {
      await close();
      fs.rmSync(process.env.DATA_DIR!, { recursive: true, force: true });
      if (server) await admin(`drop database ${name}`);
    },
  };
}
export type Demo = Awaited<ReturnType<typeof demoDatabase>>;
