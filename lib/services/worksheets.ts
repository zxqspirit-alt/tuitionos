import { and, asc, desc, eq, sql } from "drizzle-orm";
import { audit } from "../audit/audit";
import { type Ctx, requirePermission } from "../auth/permissions";
import {
  classBatch,
  questionVersion,
  subject,
  topic,
  user,
  worksheet,
  worksheetQuestion,
} from "../db/schema";
import { newId } from "../db/ids";
import { conflict, invalid, notFound } from "../http/errors";
import { assertPrintable } from "../pdf/printable";
import type { WorksheetInput } from "../validation/schemas";
import { approvedVersions } from "./questions";
import { batchScope, createOnce, inTx, PAGE_SIZE, requireBatch, requireTopics } from "./shared";

async function checkInput(ctx: Ctx, input: WorksheetInput) {
  const batch = await requireBatch(ctx, input.batchId);
  await requireTopics(ctx, batch.subjectId, input.topicIds);
  assertPrintable({ title: input.title }, "plain");
  assertPrintable({ instructions: input.instructions }, "rich");
  if (new Set(input.versionIds).size !== input.versionIds.length) {
    throw invalid("A question is in the worksheet twice.");
  }
  const approved = await approvedVersions(ctx, {
    subjectId: batch.subjectId,
    versionIds: input.versionIds,
    topicIds: input.topicIds,
  });
  if (approved.length !== input.versionIds.length) {
    throw invalid("Every question must be a current approved question from the chosen topics.");
  }
}

const setQuestions = async (tx: Ctx, worksheetId: string, versionIds: string[]) => {
  await tx.db.delete(worksheetQuestion).where(eq(worksheetQuestion.worksheetId, worksheetId));
  await tx.db.insert(worksheetQuestion).values(
    versionIds.map((questionVersionId, i) => ({
      orgId: tx.orgId,
      worksheetId,
      position: i + 1,
      questionVersionId,
    })),
  );
};

export async function createWorksheet(ctx: Ctx, input: WorksheetInput, key: string | null = null) {
  requirePermission(ctx, "revision.use");
  await checkInput(ctx, input);
  return createOnce(ctx, key, async (tx) => {
    const { versionIds, ...content } = input;
    const [row] = await tx.db
      .insert(worksheet)
      .values({ ...content, orgId: tx.orgId, seriesId: newId(), createdBy: tx.userId })
      .returning({ id: worksheet.id });
    await setQuestions(tx, row!.id, versionIds);
    await audit(tx, "worksheet.created", "worksheet", row!.id, { questions: versionIds.length });
    return row!.id;
  });
}

export async function getWorksheet(ctx: Ctx, worksheetId: string) {
  requirePermission(ctx, "revision.use");
  const [row] = await ctx.db
    .select({ worksheet, batch: classBatch, subject, approver: user.name })
    .from(worksheet)
    .innerJoin(classBatch, eq(classBatch.id, worksheet.batchId))
    .innerJoin(subject, eq(subject.id, classBatch.subjectId))
    .leftJoin(user, eq(user.id, worksheet.approvedBy))
    .where(and(eq(worksheet.id, worksheetId), batchScope(ctx)));
  if (!row) throw notFound("Worksheet");
  const [questions, revisions] = await Promise.all([
    ctx.db
      .select({
        position: worksheetQuestion.position,
        version: questionVersion,
        topicName: topic.name,
      })
      .from(worksheetQuestion)
      .innerJoin(questionVersion, eq(questionVersion.id, worksheetQuestion.questionVersionId))
      .innerJoin(topic, eq(topic.id, questionVersion.topicId))
      .where(eq(worksheetQuestion.worksheetId, worksheetId))
      .orderBy(asc(worksheetQuestion.position)),
    ctx.db
      .select({ id: worksheet.id, revision: worksheet.revision, state: worksheet.state })
      .from(worksheet)
      .where(eq(worksheet.seriesId, row.worksheet.seriesId))
      .orderBy(desc(worksheet.revision)),
  ]);
  return { ...row, questions, revisions };
}
export type WorksheetDetail = Awaited<ReturnType<typeof getWorksheet>>;

async function openDraft(tx: Ctx, worksheetId: string) {
  requirePermission(tx, "revision.use");
  await tx.db
    .select({ id: worksheet.id })
    .from(worksheet)
    .where(and(eq(worksheet.id, worksheetId), eq(worksheet.orgId, tx.orgId)))
    .for("update");
  const found = await getWorksheet(tx, worksheetId);
  if (found.worksheet.state === "approved") {
    throw conflict("This worksheet is approved and cannot change. Make a new revision to edit it.");
  }
  return found;
}

export async function saveWorksheet(ctx: Ctx, worksheetId: string, input: WorksheetInput) {
  return inTx(ctx, async (tx) => {
    const { worksheet: row } = await openDraft(tx, worksheetId);
    if (row.batchId !== input.batchId) throw invalid("A worksheet keeps its class batch.");
    await checkInput(tx, input);
    const { title, instructions, topicIds, versionIds } = input;
    await tx.db
      .update(worksheet)
      .set({ title, instructions, topicIds })
      .where(eq(worksheet.id, worksheetId));
    await setQuestions(tx, worksheetId, versionIds);
    await audit(tx, "worksheet.saved", "worksheet", worksheetId, { questions: versionIds.length });
  });
}

export async function approveWorksheet(ctx: Ctx, worksheetId: string) {
  return inTx(ctx, async (tx) => {
    const { questions } = await openDraft(tx, worksheetId);
    if (questions.length === 0) throw conflict("Add at least one question.");
    await tx.db
      .update(worksheet)
      .set({ state: "approved", approvedBy: tx.userId, approvedAt: new Date() })
      .where(eq(worksheet.id, worksheetId));
    await audit(tx, "worksheet.approved", "worksheet", worksheetId, {
      questions: questions.length,
    });
  });
}

export async function reviseWorksheet(ctx: Ctx, worksheetId: string) {
  return inTx(ctx, async (tx) => {
    const { worksheet: row, questions, revisions } = await getWorksheet(tx, worksheetId);
    if (revisions[0]!.id !== worksheetId || row.state === "draft") {
      throw conflict("A newer revision of this worksheet already exists.");
    }
    const { id: _id, createdAt: _created, ...content } = row;
    const [copy] = await tx.db
      .insert(worksheet)
      .values({
        ...content,
        revision: row.revision + 1,
        state: "draft",
        createdBy: tx.userId,
        approvedAt: null,
        approvedBy: null,
      })
      .returning({ id: worksheet.id });
    await setQuestions(
      tx,
      copy!.id,
      questions.map((q) => q.version.id),
    );
    await audit(tx, "worksheet.revised", "worksheet", copy!.id, { revision: row.revision + 1 });
    return copy!.id;
  });
}

export async function deleteWorksheetDraft(ctx: Ctx, worksheetId: string) {
  return inTx(ctx, async (tx) => {
    await openDraft(tx, worksheetId);
    await tx.db.delete(worksheet).where(eq(worksheet.id, worksheetId));
    await audit(tx, "worksheet.draft_deleted", "worksheet", worksheetId);
  });
}

export async function listWorksheets(ctx: Ctx, page = 1) {
  requirePermission(ctx, "revision.use");
  const where = and(
    batchScope(ctx),
    eq(
      worksheet.revision,
      sql`(select max(w.revision) from ${worksheet} w where w.series_id = ${worksheet.seriesId})`,
    ),
  );
  const current = Math.max(1, page);
  const [items, [total]] = await Promise.all([
    ctx.db
      .select({
        id: worksheet.id,
        title: worksheet.title,
        state: worksheet.state,
        revision: worksheet.revision,
        batch: classBatch.label,
        createdAt: worksheet.createdAt,
        questions: sql<number>`(select count(*)::int from ${worksheetQuestion} q where q.worksheet_id = ${worksheet.id})`,
      })
      .from(worksheet)
      .innerJoin(classBatch, eq(classBatch.id, worksheet.batchId))
      .where(where)
      .orderBy(desc(worksheet.createdAt), worksheet.id)
      .limit(PAGE_SIZE)
      .offset((current - 1) * PAGE_SIZE),
    ctx.db
      .select({ n: sql<number>`count(*)::int` })
      .from(worksheet)
      .innerJoin(classBatch, eq(classBatch.id, worksheet.batchId))
      .where(where),
  ]);
  return {
    items,
    page: current,
    total: total!.n,
    pages: Math.max(1, Math.ceil(total!.n / PAGE_SIZE)),
  };
}
