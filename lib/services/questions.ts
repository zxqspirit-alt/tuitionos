import { and, count, desc, eq, exists, ilike, inArray, max, ne, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { audit } from "../audit/audit";
import { type Ctx, requirePermission } from "../auth/permissions";
import { asset, question, questionVersion, topic, user } from "../db/schema";
import type { Candidate } from "../domain/selection";
import { formatMarks } from "../domain/marks";
import { questionProblems } from "../domain/question";
import { conflict, invalid, notFound } from "../http/errors";
import { assertPrintable } from "../pdf/printable";
import type { QuestionInput } from "../validation/schemas";
import { createOnce, inTx, PAGE_SIZE, requireSubject, requireTopics } from "./shared";

export type QuestionVersion = typeof questionVersion.$inferSelect;

export type BankFilter = {
  q?: string;
  subjectId?: string;
  topicId?: string;
  difficulty?: "easy" | "medium" | "hard";
  type?: "mcq" | "short" | "long";
  state?: "draft" | "review" | "approved" | "archived";
  page?: number;
};

const like = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

export async function listQuestions(ctx: Ctx, filter: BankFilter) {
  requirePermission(ctx, "bank.read");
  const other = alias(questionVersion, "other");
  const latest = sql`${questionVersion.version} = (select max(${other.version}) from ${questionVersion} ${sql.raw('"other"')} where ${other.questionId} = ${question.id})`;
  const approved = ctx.db
    .select({ one: sql`1` })
    .from(other)
    .where(and(eq(other.questionId, question.id), eq(other.state, "approved")));
  const where = and(
    eq(question.orgId, ctx.orgId),
    latest,
    eq(question.archived, filter.state === "archived"),
    filter.state === "approved" ? exists(approved) : undefined,
    filter.state === "draft" || filter.state === "review"
      ? eq(questionVersion.state, filter.state)
      : undefined,
    filter.subjectId ? eq(question.subjectId, filter.subjectId) : undefined,
    filter.topicId ? eq(questionVersion.topicId, filter.topicId) : undefined,
    filter.difficulty ? eq(questionVersion.difficulty, filter.difficulty) : undefined,
    filter.type ? eq(questionVersion.type, filter.type) : undefined,
    filter.q ? ilike(questionVersion.prompt, like(filter.q)) : undefined,
  );
  const page = Math.max(1, filter.page ?? 1);
  const from = ctx.db
    .select({
      id: question.id,
      archived: question.archived,
      version: questionVersion.version,
      state: questionVersion.state,
      prompt: questionVersion.prompt,
      type: questionVersion.type,
      difficulty: questionVersion.difficulty,
      marks: questionVersion.marks,
      topic: topic.name,
      source: questionVersion.source,
      author: user.name,
      inUse: sql<
        number | null
      >`(select max(o.version) from ${questionVersion} o where o.question_id = ${question.id} and o.state = 'approved')`,
    })
    .from(question)
    .innerJoin(questionVersion, eq(questionVersion.questionId, question.id))
    .innerJoin(topic, eq(topic.id, questionVersion.topicId))
    .innerJoin(user, eq(user.id, questionVersion.createdBy));
  const [items, [total]] = await Promise.all([
    from
      .where(where)
      .orderBy(topic.position, questionVersion.marks, question.id)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    ctx.db
      .select({ n: count() })
      .from(question)
      .innerJoin(questionVersion, eq(questionVersion.questionId, question.id))
      .where(where),
  ]);
  return { items, page, total: total!.n, pages: Math.max(1, Math.ceil(total!.n / PAGE_SIZE)) };
}

export async function getQuestion(ctx: Ctx, questionId: string) {
  requirePermission(ctx, "bank.read");
  const [row] = await ctx.db
    .select()
    .from(question)
    .where(and(eq(question.id, questionId), eq(question.orgId, ctx.orgId)));
  if (!row) throw notFound("Question");
  const author = alias(user, "author");
  const approver = alias(user, "approver");
  const versions = await ctx.db
    .select({ version: questionVersion, author: author.name, approver: approver.name })
    .from(questionVersion)
    .innerJoin(author, eq(author.id, questionVersion.createdBy))
    .leftJoin(approver, eq(approver.id, questionVersion.approvedBy))
    .where(eq(questionVersion.questionId, questionId))
    .orderBy(desc(questionVersion.version));
  return {
    ...row,
    versions: versions.map((v) => ({ ...v.version, author: v.author, approver: v.approver })),
  };
}

const richFields = (q: QuestionInput): Record<string, string> => ({
  prompt: q.prompt,
  answer: q.answer,
  solution: q.solution,
  ...(q.type === "mcq" ? { options: q.options.join("\n") } : {}),
  rubric: q.rubric.map((r) => r.step).join("\n"),
});

async function checkContent(ctx: Ctx, input: QuestionInput) {
  await requireSubject(ctx, input.subjectId);
  await requireTopics(ctx, input.subjectId, [input.topicId]);
  assertPrintable(richFields(input), "rich");
  if (input.diagramId) {
    const [file] = await ctx.db
      .select({ id: asset.id })
      .from(asset)
      .where(and(eq(asset.id, input.diagramId), eq(asset.orgId, ctx.orgId)));
    if (!file) throw notFound("Diagram");
    if (!input.diagramAlt) {
      throw invalid("Check the highlighted fields.", { diagramAlt: "Describe the diagram." });
    }
  }
  const mcq = input.type === "mcq";
  return {
    topicId: input.topicId,
    type: input.type,
    difficulty: input.difficulty,
    prompt: input.prompt,
    options: mcq ? input.options : [],
    correctOption: mcq ? input.correctOption : null,
    answer: mcq ? "" : input.answer,
    solution: input.solution,
    rubric: input.rubric,
    marks: input.marks,
    source: input.source,
    sourcePermission: input.sourcePermission,
    diagramId: input.diagramId,
    diagramAlt: input.diagramId ? input.diagramAlt : "",
  };
}

export async function createQuestion(ctx: Ctx, input: QuestionInput, key: string | null = null) {
  requirePermission(ctx, "bank.write");
  const content = await checkContent(ctx, input);
  return createOnce(ctx, key, async (tx) => {
    const [row] = await tx.db
      .insert(question)
      .values({ orgId: tx.orgId, subjectId: input.subjectId, createdBy: tx.userId })
      .returning({ id: question.id });
    await tx.db.insert(questionVersion).values({
      ...content,
      orgId: tx.orgId,
      questionId: row!.id,
      version: 1,
      createdBy: tx.userId,
    });
    await audit(tx, "question.created", "question", row!.id);
    return row!.id;
  });
}

async function lockVersion(tx: Ctx, versionId: string) {
  const [row] = await tx.db
    .select()
    .from(questionVersion)
    .where(and(eq(questionVersion.id, versionId), eq(questionVersion.orgId, tx.orgId)))
    .for("update");
  if (!row) throw notFound("Question version");
  return row;
}

/** Staff may change only the questions they wrote. */
function requireAuthor(ctx: Ctx, version: QuestionVersion) {
  requirePermission(ctx, "bank.write");
  if (ctx.role === "staff" && version.createdBy !== ctx.userId) {
    throw conflict(
      "Another teacher is working on this version. Ask them or the owner to change it.",
    );
  }
}

export async function saveDraft(ctx: Ctx, versionId: string, input: QuestionInput) {
  requirePermission(ctx, "bank.write");
  const content = await checkContent(ctx, input);
  return inTx(ctx, async (tx) => {
    const row = await lockVersion(tx, versionId);
    requireAuthor(tx, row);
    if (row.state !== "draft") throw conflict("Only a draft can be edited. Create a new version.");
    const [parent] = await tx.db.select().from(question).where(eq(question.id, row.questionId));
    if (parent!.subjectId !== input.subjectId) {
      throw invalid("Check the highlighted fields.", {
        subjectId: "A question keeps its subject.",
      });
    }
    await tx.db
      .update(questionVersion)
      .set({ ...content, updatedAt: new Date() })
      .where(eq(questionVersion.id, versionId));
    await audit(tx, "question.saved", "question", row.questionId, { version: row.version });
  });
}

function assertComplete(row: QuestionVersion) {
  const problems = questionProblems(row);
  if (Object.keys(problems).length > 0) {
    throw invalid("Finish the highlighted fields before review.", problems);
  }
}

export async function submitForReview(ctx: Ctx, versionId: string) {
  return inTx(ctx, async (tx) => {
    const row = await lockVersion(tx, versionId);
    requireAuthor(tx, row);
    if (row.state !== "draft") throw conflict("This version was already submitted.");
    assertComplete(row);
    await tx.db
      .update(questionVersion)
      .set({ state: "review", reviewNote: "", updatedAt: new Date() })
      .where(eq(questionVersion.id, versionId));
    await audit(tx, "question.submitted", "question", row.questionId, { version: row.version });
  });
}

export async function reviewVersion(
  ctx: Ctx,
  versionId: string,
  { decision, note }: { decision: "approve" | "return"; note: string },
) {
  requirePermission(ctx, "bank.review");
  return inTx(ctx, async (tx) => {
    const row = await lockVersion(tx, versionId);
    if (row.state !== "review") throw conflict("This version is not waiting for review.");
    if (decision === "approve") assertComplete(row);
    await tx.db
      .update(questionVersion)
      .set(
        decision === "approve"
          ? { state: "approved", reviewNote: note, approvedBy: tx.userId, approvedAt: new Date() }
          : { state: "draft", reviewNote: note, updatedAt: new Date() },
      )
      .where(eq(questionVersion.id, versionId));
    await audit(
      tx,
      decision === "approve" ? "question.approved" : "question.returned",
      "question",
      row.questionId,
      { version: row.version },
    );
  });
}

/** Starts the next version. The approved one stays in use, and in every paper that has it. */
export async function newQuestionVersion(ctx: Ctx, questionId: string) {
  requirePermission(ctx, "bank.write");
  return inTx(ctx, async (tx) => {
    await lockQuestion(tx, questionId);
    const [last] = await tx.db
      .select()
      .from(questionVersion)
      .where(eq(questionVersion.questionId, questionId))
      .orderBy(desc(questionVersion.version))
      .limit(1);
    if (last!.state !== "approved") throw conflict("A newer version is already open.");
    const { id: _id, createdAt: _created, updatedAt: _updated, ...content } = last!;
    await tx.db.insert(questionVersion).values({
      ...content,
      version: last!.version + 1,
      state: "draft",
      reviewNote: "",
      createdBy: tx.userId,
      approvedBy: null,
      approvedAt: null,
    });
    await audit(tx, "question.revised", "question", questionId, { version: last!.version + 1 });
  });
}

async function lockQuestion(tx: Ctx, questionId: string) {
  const [row] = await tx.db
    .select()
    .from(question)
    .where(and(eq(question.id, questionId), eq(question.orgId, tx.orgId)))
    .for("update");
  if (!row) throw notFound("Question");
  return row;
}

export async function setArchived(ctx: Ctx, questionId: string, archived: boolean) {
  requirePermission(ctx, "bank.review");
  return inTx(ctx, async (tx) => {
    await lockQuestion(tx, questionId);
    await tx.db.update(question).set({ archived }).where(eq(question.id, questionId));
    await audit(tx, archived ? "question.archived" : "question.restored", "question", questionId);
  });
}

/** Discards an open draft. If it is the only version, the question goes too. */
export async function deleteDraft(ctx: Ctx, versionId: string) {
  return inTx(ctx, async (tx) => {
    const row = await lockVersion(tx, versionId);
    requireAuthor(tx, row);
    if (row.state !== "draft") throw conflict("Only a draft can be deleted.");
    const [others] = await tx.db
      .select({ n: max(questionVersion.version) })
      .from(questionVersion)
      .where(
        and(eq(questionVersion.questionId, row.questionId), ne(questionVersion.id, versionId)),
      );
    if (others!.n === null) await tx.db.delete(question).where(eq(question.id, row.questionId));
    else await tx.db.delete(questionVersion).where(eq(questionVersion.id, versionId));
    await audit(tx, "question.draft_deleted", "question", row.questionId, { version: row.version });
    return { questionRemains: others!.n !== null };
  });
}

/** The newest approved version of every question that is not archived. */
export async function approvedVersions(
  ctx: Ctx,
  filter: {
    subjectId: string;
    topicIds?: string[];
    difficulty?: string;
    type?: string;
    marks?: string;
    q?: string;
    versionIds?: string[];
  },
) {
  requirePermission(ctx, "bank.read");
  const conditions: (SQL | undefined)[] = [
    eq(question.orgId, ctx.orgId),
    eq(question.subjectId, filter.subjectId),
    eq(question.archived, false),
    eq(questionVersion.state, "approved"),
    sql`${questionVersion.version} = (select max(o.version) from ${questionVersion} o where o.question_id = ${question.id} and o.state = 'approved')`,
    filter.topicIds?.length ? inArray(questionVersion.topicId, filter.topicIds) : undefined,
    filter.difficulty ? sql`${questionVersion.difficulty}::text = ${filter.difficulty}` : undefined,
    filter.type ? sql`${questionVersion.type}::text = ${filter.type}` : undefined,
    filter.marks ? eq(questionVersion.marks, filter.marks) : undefined,
    filter.q ? ilike(questionVersion.prompt, like(filter.q)) : undefined,
    filter.versionIds ? inArray(questionVersion.id, filter.versionIds) : undefined,
  ];
  const rows = await ctx.db
    .select({ version: questionVersion, topicName: topic.name })
    .from(question)
    .innerJoin(questionVersion, eq(questionVersion.questionId, question.id))
    .innerJoin(topic, eq(topic.id, questionVersion.topicId))
    .where(and(...conditions))
    .orderBy(topic.position, questionVersion.marks, questionVersion.difficulty, question.id);
  return rows.map((r) => ({
    ...r.version,
    marks: formatMarks(r.version.marks),
    topicName: r.topicName,
  }));
}
export type ApprovedQuestion = Awaited<ReturnType<typeof approvedVersions>>[number];

export const toCandidate = (v: QuestionVersion): Candidate => ({
  versionId: v.id,
  questionId: v.questionId,
  topicId: v.topicId,
  difficulty: v.difficulty,
  type: v.type,
  marks: v.marks,
});
