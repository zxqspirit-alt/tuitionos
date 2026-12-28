import { and, eq, type SQL } from "drizzle-orm";
import type { Ctx } from "../auth/permissions";
import { classBatch, idempotencyKey, subject, topic } from "../db/schema";
import { notFound } from "../http/errors";

export const PAGE_SIZE = 20;

/** Runs work in one transaction. Use only the context passed in, or the query waits on itself. */
export const inTx = <T>(ctx: Ctx, run: (tx: Ctx) => Promise<T>): Promise<T> =>
  ctx.db.transaction((db) => run({ ...ctx, db }));

/** Staff see their own batches. Owners and reviewers see the whole institute. */
export const batchScope = (ctx: Ctx): SQL =>
  and(
    eq(classBatch.orgId, ctx.orgId),
    ctx.role === "staff" ? eq(classBatch.teacherId, ctx.userId) : undefined,
  )!;

export async function requireBatch(ctx: Ctx, batchId: string) {
  const [row] = await ctx.db
    .select()
    .from(classBatch)
    .where(and(eq(classBatch.id, batchId), batchScope(ctx)));
  if (!row) throw notFound("Class batch");
  return row;
}

export async function requireSubject(ctx: Ctx, subjectId: string) {
  const [row] = await ctx.db
    .select()
    .from(subject)
    .where(and(eq(subject.id, subjectId), eq(subject.orgId, ctx.orgId)));
  if (!row) throw notFound("Subject");
  return row;
}

export async function requireTopics(ctx: Ctx, subjectId: string, topicIds: string[]) {
  const rows = await ctx.db
    .select()
    .from(topic)
    .where(and(eq(topic.orgId, ctx.orgId), eq(topic.subjectId, subjectId)));
  const known = new Set(rows.map((t) => t.id));
  if (topicIds.some((id) => !known.has(id))) throw notFound("Topic");
  return rows;
}

/** A repeated submission with the same key returns the first result instead of a second record. */
export async function createOnce(
  ctx: Ctx,
  key: string | null,
  create: (tx: Ctx) => Promise<string>,
): Promise<string> {
  const find = async (c: Ctx) => {
    if (!key) return undefined;
    const [row] = await c.db
      .select({ id: idempotencyKey.resultId })
      .from(idempotencyKey)
      .where(
        and(
          eq(idempotencyKey.orgId, c.orgId),
          eq(idempotencyKey.userId, c.userId),
          eq(idempotencyKey.key, key),
        ),
      );
    return row?.id;
  };
  try {
    return await inTx(ctx, async (tx) => {
      const earlier = await find(tx);
      if (earlier) return earlier;
      const id = await create(tx);
      if (key) {
        await tx.db
          .insert(idempotencyKey)
          .values({ orgId: tx.orgId, userId: tx.userId, key, resultId: id });
      }
      return id;
    });
  } catch (error) {
    // Two identical requests at once: the loser hits the unique index and reads the winner.
    const winner = await find(ctx);
    if (winner) return winner;
    throw error;
  }
}

export async function catalogue(ctx: Ctx) {
  const [subjects, topics, batches] = await Promise.all([
    ctx.db
      .select()
      .from(subject)
      .where(eq(subject.orgId, ctx.orgId))
      .orderBy(subject.grade, subject.name),
    ctx.db
      .select()
      .from(topic)
      .where(eq(topic.orgId, ctx.orgId))
      .orderBy(topic.position, topic.name),
    ctx.db.select().from(classBatch).where(batchScope(ctx)).orderBy(classBatch.label),
  ]);
  return { subjects, topics, batches };
}
export type Catalogue = Awaited<ReturnType<typeof catalogue>>;
