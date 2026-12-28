import { and, eq, inArray, sql } from "drizzle-orm";
import { audit } from "../audit/audit";
import { type Ctx, requirePermission } from "../auth/permissions";
import { organization, resultItem, resultSheet, studentCode, testRevision } from "../db/schema";
import { formatMarks, parseMarkEntry } from "../domain/marks";
import { type ScoredItem, studentTotal, topicSummary } from "../domain/results";
import { conflict, invalid, notFound } from "../http/errors";
import { inTx } from "./shared";
import { getSlots, getTest } from "./tests";

/** Marks belong to one approved revision. Without a choice, prefer the one that already has marks. */
async function pickRevision(ctx: Ctx, testId: string, revisionId?: string) {
  const found = await getTest(ctx, testId);
  const approved = found.revisions.filter((r) => r.state === "approved");
  if (revisionId) {
    const chosen = approved.find((r) => r.id === revisionId);
    if (!chosen) throw notFound("Approved paper");
    return { ...found, approved, revision: chosen };
  }
  if (approved.length === 0) return { ...found, approved, revision: null };
  const sheets = await ctx.db
    .select({ revisionId: resultSheet.revisionId })
    .from(resultSheet)
    .where(
      inArray(
        resultSheet.revisionId,
        approved.map((r) => r.id),
      ),
    );
  const withMarks = approved.find((r) => sheets.some((s) => s.revisionId === r.id));
  return { ...found, approved, revision: withMarks ?? approved[0]! };
}

export async function getResults(ctx: Ctx, testId: string, revisionId?: string) {
  requirePermission(ctx, "results.use");
  const found = await pickRevision(ctx, testId, revisionId);
  if (!found.revision) return { ...found, revision: null };
  const [[sheet], slots, roster] = await Promise.all([
    ctx.db.select().from(resultSheet).where(eq(resultSheet.revisionId, found.revision.id)),
    getSlots(ctx, found.revision.id),
    ctx.db
      .select()
      .from(studentCode)
      .where(and(eq(studentCode.batchId, found.batch.id), eq(studentCode.orgId, ctx.orgId)))
      .orderBy(studentCode.code),
  ]);
  const stored = sheet
    ? await ctx.db.select().from(resultItem).where(eq(resultItem.sheetId, sheet.id))
    : [];
  const byCell = new Map(stored.map((i) => [`${i.studentCodeId}:${i.testQuestionId}`, i]));
  const withMarks = new Set(stored.map((i) => i.studentCodeId));
  // Inactive codes stay visible where they already have marks.
  const students = roster
    .filter((s) => s.active || withMarks.has(s.id))
    .map((s) => {
      const items: ScoredItem[] = slots.map((slot) => {
        const cell = byCell.get(`${s.id}:${slot.id}`);
        return {
          studentId: s.id,
          questionId: slot.id,
          topicId: slot.version!.topicId,
          max: slot.maxMarks,
          status: cell?.status ?? "missing",
          earned: cell?.earnedMarks ? formatMarks(cell.earnedMarks) : null,
        };
      });
      return { id: s.id, code: s.code, items, total: studentTotal(items) };
    });
  return {
    ...found,
    revision: found.revision,
    sheet: sheet ?? null,
    lock: sheet?.lock ?? 0,
    slots,
    students,
  };
}
export type Results = Extract<Awaited<ReturnType<typeof getResults>>, { slots: unknown }>;

async function requireResults(ctx: Ctx, testId: string, revisionId: string): Promise<Results> {
  const results = await getResults(ctx, testId, revisionId);
  if (!("slots" in results)) throw notFound("Approved paper");
  return results;
}

/** Locks the sheet row, creating it on first use, and checks nobody else saved in between. */
async function openSheet(tx: Ctx, revisionId: string, lock: number) {
  await tx.db
    .select({ id: testRevision.id })
    .from(testRevision)
    .where(eq(testRevision.id, revisionId))
    .for("update");
  const [sheet] = await tx.db
    .select()
    .from(resultSheet)
    .where(eq(resultSheet.revisionId, revisionId));
  if ((sheet?.lock ?? 0) !== lock) {
    throw conflict("These marks were changed somewhere else. Reload to see the latest marks.");
  }
  if (!sheet) {
    const [created] = await tx.db
      .insert(resultSheet)
      .values({ orgId: tx.orgId, revisionId })
      .returning();
    return created!;
  }
  await tx.db
    .update(resultSheet)
    .set({ lock: lock + 1, updatedAt: new Date() })
    .where(eq(resultSheet.id, sheet.id));
  return sheet;
}

export async function saveResults(
  ctx: Ctx,
  testId: string,
  input: {
    revisionId: string;
    lock: number;
    notes?: string;
    entries: { studentCodeId: string; testQuestionId: string; value: string }[];
  },
) {
  requirePermission(ctx, "results.use");
  return inTx(ctx, async (tx) => {
    const { slots, students } = await requireResults(tx, testId, input.revisionId);
    const sheet = await openSheet(tx, input.revisionId, input.lock);
    if (sheet.state === "verified" && input.entries.length > 0) {
      throw conflict("These marks are verified. Reopen them to make a correction.");
    }
    const maxOf = new Map(slots.map((s) => [s.id, s.maxMarks]));
    const known = new Set(students.map((s) => s.id));
    const errors: Record<string, string> = {};
    const rows = new Map<string, typeof resultItem.$inferInsert>();
    for (const e of input.entries) {
      const max = maxOf.get(e.testQuestionId);
      if (!max || !known.has(e.studentCodeId)) throw notFound("Marks cell");
      const cell = `${e.studentCodeId}:${e.testQuestionId}`;
      const { entry, error } = parseMarkEntry(e.value, max);
      if (!entry) {
        errors[cell] = error!;
        continue;
      }
      rows.set(cell, {
        orgId: tx.orgId,
        sheetId: sheet.id,
        studentCodeId: e.studentCodeId,
        testQuestionId: e.testQuestionId,
        status: entry.status,
        earnedMarks: entry.status === "graded" ? entry.marks : null,
      });
    }
    if (Object.keys(errors).length > 0) {
      throw invalid("Some marks need correcting. Nothing was saved.", errors);
    }
    const values = [...rows.values()];
    for (let i = 0; i < values.length; i += 500) {
      await tx.db
        .insert(resultItem)
        .values(values.slice(i, i + 500))
        .onConflictDoUpdate({
          target: [resultItem.sheetId, resultItem.studentCodeId, resultItem.testQuestionId],
          set: { status: sql`excluded.status`, earnedMarks: sql`excluded.earned_marks` },
        });
    }
    if (input.notes !== undefined) {
      await tx.db
        .update(resultSheet)
        .set({ notes: input.notes })
        .where(eq(resultSheet.id, sheet.id));
    }
    await audit(tx, "results.saved", "test", testId, { cells: values.length });
  });
}

export async function verifyResults(ctx: Ctx, testId: string, revisionId: string, lock: number) {
  requirePermission(ctx, "results.use");
  return inTx(ctx, async (tx) => {
    const { students } = await requireResults(tx, testId, revisionId);
    if (lock === 0) throw conflict("Enter marks before verifying them.");
    const sheet = await openSheet(tx, revisionId, lock);
    if (sheet.state === "verified") throw conflict("These marks are already verified.");
    const incomplete = students.filter((s) => s.total.state === "incomplete");
    if (students.length === 0 || incomplete.length > 0) {
      throw conflict(
        `Marks are missing for ${incomplete.map((s) => s.code).join(", ") || "every student"}. Enter a mark or AB in every blank cell.`,
      );
    }
    await tx.db
      .update(resultSheet)
      .set({ state: "verified", confirmedBy: tx.userId, confirmedAt: new Date() })
      .where(eq(resultSheet.id, sheet.id));
    await audit(tx, "results.verified", "test", testId, { students: students.length });
  });
}

export async function reopenResults(
  ctx: Ctx,
  testId: string,
  input: { revisionId: string; lock: number; reason: string },
) {
  requirePermission(ctx, "results.use");
  return inTx(ctx, async (tx) => {
    await requireResults(tx, testId, input.revisionId);
    const sheet = await openSheet(tx, input.revisionId, input.lock);
    if (sheet.state !== "verified") throw conflict("These marks are already open.");
    await tx.db
      .update(resultSheet)
      .set({ state: "draft", confirmedBy: null, confirmedAt: null })
      .where(eq(resultSheet.id, sheet.id));
    await audit(tx, "results.reopened", "test", testId, { reason: input.reason });
  });
}

export async function getInsights(ctx: Ctx, testId: string, revisionId?: string) {
  const results = await getResults(ctx, testId, revisionId);
  if (!("slots" in results)) return { results: null, topics: [], threshold: 0 };
  const [org] = await ctx.db.select().from(organization).where(eq(organization.id, ctx.orgId));
  const names = new Map(results.slots.map((s) => [s.version!.topicId, s.topicName!]));
  const topics = topicSummary(
    results.students.flatMap((s) => s.items),
    org!.revisionThreshold,
  ).map((t) => ({ ...t, name: names.get(t.topicId)! }));
  return { results, topics, threshold: org!.revisionThreshold };
}

/** Codes and marks only. Blank means missing, so nothing turns into a zero in a spreadsheet. */
export async function resultsCsv(ctx: Ctx, testId: string, revisionId?: string): Promise<string> {
  const results = await getResults(ctx, testId, revisionId);
  if (!("slots" in results)) throw notFound("Approved paper");
  const header = ["Student code", ...results.slots.map((s) => `Q${s.position} (${s.maxMarks})`)];
  const rows = results.students.map((s) => [
    s.code,
    ...s.items.map((i) => (i.status === "graded" ? i.earned! : i.status === "absent" ? "AB" : "")),
    s.total.state === "absent" ? "AB" : s.total.earned,
    s.total.outOf,
    s.total.state,
  ]);
  await audit(ctx, "results.exported", "test", testId, { students: rows.length });
  return [[...header, "Total", "Out of", "Status"], ...rows].map((r) => r.join(",")).join("\r\n");
}
