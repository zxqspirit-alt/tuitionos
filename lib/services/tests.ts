import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { audit } from "../audit/audit";
import { type Ctx, requirePermission } from "../auth/permissions";
import {
  classBatch,
  questionVersion,
  resultSheet,
  subject,
  test,
  testQuestion,
  testRevision,
  testTemplate,
  topic,
  user,
} from "../db/schema";
import {
  type Blueprint,
  blueprintProblems,
  blueprintUnits,
  slotRules,
  type SlotRule,
} from "../domain/blueprint";
import { formatMarks, fromUnits, toUnits } from "../domain/marks";
import { questionProblems } from "../domain/question";
import { type Candidate, ruleBreaks, selectQuestions } from "../domain/selection";
import { conflict, invalid, notFound } from "../http/errors";
import { assertPrintable } from "../pdf/printable";
import type { RevisionChange, TestInput } from "../validation/schemas";
import { approvedVersions, toCandidate } from "./questions";
import {
  batchScope,
  createOnce,
  inTx,
  PAGE_SIZE,
  requireBatch,
  requireSubject,
  requireTopics,
} from "./shared";

export type TestRevision = typeof testRevision.$inferSelect;
type Slot = typeof testQuestion.$inferSelect;

const ruleOf = (slot: Slot): SlotRule => ({
  ...slot.rule,
  sectionIndex: slot.sectionIndex,
  position: slot.position,
  marks: slot.maxMarks,
});

/** Approved questions this batch may get, without ones it already had if repeats are off. */
async function candidatesFor(
  ctx: Ctx,
  batch: typeof classBatch.$inferSelect,
  blueprint: Blueprint,
  testId?: string,
): Promise<Candidate[]> {
  const versions = await approvedVersions(ctx, { subjectId: batch.subjectId });
  if (!blueprint.avoidRepeats) return versions.map(toCandidate);
  const used = await ctx.db
    .selectDistinct({ questionId: questionVersion.questionId })
    .from(testQuestion)
    .innerJoin(testRevision, eq(testRevision.id, testQuestion.revisionId))
    .innerJoin(test, eq(test.id, testRevision.testId))
    .innerJoin(questionVersion, eq(questionVersion.id, testQuestion.questionVersionId))
    .where(
      and(
        eq(test.batchId, batch.id),
        eq(testRevision.state, "approved"),
        testId ? ne(test.id, testId) : undefined,
      ),
    );
  const usedIds = new Set(used.map((u) => u.questionId));
  return versions.filter((v) => !usedIds.has(v.questionId)).map(toCandidate);
}

export async function checkBlueprint(ctx: Ctx, input: { batchId: string; blueprint: Blueprint }) {
  requirePermission(ctx, "tests.write");
  const batch = await requireBatch(ctx, input.batchId);
  await requireTopics(ctx, batch.subjectId, input.blueprint.topicIds);
  const problems = blueprintProblems(input.blueprint);
  const rules = slotRules(input.blueprint);
  const filled = selectQuestions(rules, await candidatesFor(ctx, batch, input.blueprint), "check");
  return {
    problems,
    total: fromUnits(blueprintUnits(input.blueprint)),
    sections: input.blueprint.sections.map((s, i) => {
      const mine = rules.filter((r) => r.sectionIndex === i);
      return {
        title: s.title,
        needed: mine.length,
        available: mine.filter((r) => filled.has(r.position)).length,
      };
    }),
  };
}

export async function createTest(ctx: Ctx, input: TestInput, key: string | null = null) {
  requirePermission(ctx, "tests.write");
  const batch = await requireBatch(ctx, input.batchId);
  await requireTopics(ctx, batch.subjectId, input.blueprint.topicIds);
  const problems = blueprintProblems(input.blueprint);
  if (problems.length > 0) throw invalid(problems.join(" "), { blueprint: problems.join(" ") });
  assertPrintable(
    { title: input.title, sections: input.blueprint.sections.map((s) => s.title).join(" ") },
    "plain",
  );
  assertPrintable({ instructions: input.instructions }, "rich");
  if (input.templateId) await requireTemplate(ctx, input.templateId);
  return createOnce(ctx, key, async (tx) => {
    const [row] = await tx.db
      .insert(test)
      .values({
        orgId: tx.orgId,
        batchId: batch.id,
        templateId: input.templateId,
        createdBy: tx.userId,
      })
      .returning({ id: test.id });
    const [revision] = await tx.db
      .insert(testRevision)
      .values({
        orgId: tx.orgId,
        testId: row!.id,
        revision: 1,
        title: input.title,
        instructions: input.instructions,
        testDate: input.testDate,
        durationMinutes: input.durationMinutes,
        totalMarks: input.blueprint.targetMarks,
        blueprint: input.blueprint,
        seed: row!.id,
      })
      .returning();
    const rules = slotRules(input.blueprint);
    const chosen = selectQuestions(rules, await candidatesFor(tx, batch, input.blueprint), row!.id);
    await tx.db.insert(testQuestion).values(
      rules.map((r) => ({
        orgId: tx.orgId,
        revisionId: revision!.id,
        position: r.position,
        sectionIndex: r.sectionIndex,
        maxMarks: r.marks,
        rule: { types: r.types, difficulties: r.difficulties, topicIds: r.topicIds },
        questionVersionId: chosen.get(r.position)?.versionId ?? null,
      })),
    );
    await audit(tx, "test.created", "test", row!.id, { slots: rules.length, filled: chosen.size });
    return row!.id;
  });
}

export async function listTests(
  ctx: Ctx,
  filter: {
    page?: number;
    state?: "draft" | "approved";
    batchId?: string;
    hasApproved?: boolean;
  } = {},
) {
  requirePermission(ctx, "tests.read");
  const page = Math.max(1, filter.page ?? 1);
  const where = and(
    batchScope(ctx),
    eq(
      testRevision.revision,
      sql`(select max(r.revision) from ${testRevision} r where r.test_id = ${test.id})`,
    ),
    filter.state ? eq(testRevision.state, filter.state) : undefined,
    filter.batchId ? eq(test.batchId, filter.batchId) : undefined,
    filter.hasApproved
      ? sql`exists (select 1 from ${testRevision} r where r.test_id = ${test.id} and r.state = 'approved')`
      : undefined,
  );
  const [items, [total]] = await Promise.all([
    ctx.db
      .select({
        id: test.id,
        title: testRevision.title,
        testDate: testRevision.testDate,
        state: testRevision.state,
        revision: testRevision.revision,
        totalMarks: testRevision.totalMarks,
        durationMinutes: testRevision.durationMinutes,
        batch: classBatch.label,
        empty: sql<number>`(select count(*)::int from ${testQuestion} q where q.revision_id = ${testRevision.id} and q.question_version_id is null)`,
        approvedRevision: sql<
          number | null
        >`(select max(r.revision) from ${testRevision} r where r.test_id = ${test.id} and r.state = 'approved')`,
        sheet: sql<
          "draft" | "verified" | null
        >`(select s.state::text from ${resultSheet} s join ${testRevision} r on r.id = s.revision_id where r.test_id = ${test.id} order by r.revision desc limit 1)`,
      })
      .from(test)
      .innerJoin(classBatch, eq(classBatch.id, test.batchId))
      .innerJoin(testRevision, eq(testRevision.testId, test.id))
      .where(where)
      .orderBy(desc(testRevision.testDate), test.id)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    ctx.db
      .select({ n: count() })
      .from(test)
      .innerJoin(classBatch, eq(classBatch.id, test.batchId))
      .innerJoin(testRevision, eq(testRevision.testId, test.id))
      .where(where),
  ]);
  return { items, page, total: total!.n, pages: Math.max(1, Math.ceil(total!.n / PAGE_SIZE)) };
}

export async function getTest(ctx: Ctx, testId: string) {
  requirePermission(ctx, "tests.read");
  const [row] = await ctx.db
    .select({ test, batch: classBatch, subject })
    .from(test)
    .innerJoin(classBatch, eq(classBatch.id, test.batchId))
    .innerJoin(subject, eq(subject.id, classBatch.subjectId))
    .where(and(eq(test.id, testId), batchScope(ctx)));
  if (!row) throw notFound("Test");
  const revisions = await ctx.db
    .select()
    .from(testRevision)
    .where(eq(testRevision.testId, testId))
    .orderBy(desc(testRevision.revision));
  return { ...row, revisions };
}

export async function getSlots(ctx: Ctx, revisionId: string) {
  const rows = await ctx.db
    .select({ slot: testQuestion, version: questionVersion, topicName: topic.name })
    .from(testQuestion)
    .leftJoin(questionVersion, eq(questionVersion.id, testQuestion.questionVersionId))
    .leftJoin(topic, eq(topic.id, questionVersion.topicId))
    .where(and(eq(testQuestion.revisionId, revisionId), eq(testQuestion.orgId, ctx.orgId)))
    .orderBy(asc(testQuestion.position));
  return rows.map((r) => ({
    ...r.slot,
    maxMarks: formatMarks(r.slot.maxMarks),
    version: r.version,
    topicName: r.topicName,
    breaks: r.version ? ruleBreaks(ruleOf(r.slot), toCandidate(r.version)) : [],
  }));
}
export type PaperSlot = Awaited<ReturnType<typeof getSlots>>[number];

/** A revision with its test, batch and questions, if the caller may see it. */
export async function getRevision(ctx: Ctx, revisionId: string) {
  const [row] = await ctx.db
    .select({ testId: testRevision.testId })
    .from(testRevision)
    .where(and(eq(testRevision.id, revisionId), eq(testRevision.orgId, ctx.orgId)));
  if (!row) throw notFound("Test");
  const found = await getTest(ctx, row.testId);
  const revision = found.revisions.find((r) => r.id === revisionId)!;
  let approver: string | null = null;
  if (revision.approvedBy) {
    const [who] = await ctx.db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, revision.approvedBy));
    approver = who?.name ?? null;
  }
  return { ...found, revision, approver, slots: await getSlots(ctx, revisionId) };
}
export type Paper = Awaited<ReturnType<typeof getRevision>>;

/** Locks a draft for change. A stale lock number means someone else saved first. */
async function openDraft(tx: Ctx, revisionId: string, lock: number) {
  requirePermission(tx, "tests.write");
  const [row] = await tx.db
    .select()
    .from(testRevision)
    .where(and(eq(testRevision.id, revisionId), eq(testRevision.orgId, tx.orgId)))
    .for("update");
  if (!row) throw notFound("Test");
  const { batch } = await getTest(tx, row.testId);
  if (row.state === "approved") {
    throw conflict("This paper is approved and cannot change. Make a new revision to edit it.");
  }
  if (row.lock !== lock) {
    throw conflict("This paper was changed somewhere else. Reload to see the latest version.");
  }
  await tx.db
    .update(testRevision)
    .set({ lock: lock + 1, updatedAt: new Date() })
    .where(eq(testRevision.id, revisionId));
  return { revision: row, batch };
}

export async function fillSlots(
  ctx: Ctx,
  testId: string,
  { lock, mode }: { lock: number; mode: "empty" | "all" },
) {
  requirePermission(ctx, "tests.write");
  return inTx(ctx, async (tx) => {
    const { revisions } = await getTest(tx, testId);
    const draft = revisions.find((r) => r.state === "draft");
    if (!draft) throw conflict("This paper is approved. Make a new revision to edit it.");
    const { batch } = await openDraft(tx, draft.id, lock);
    const slots = await getSlots(tx, draft.id);
    const kept = new Map(
      mode === "all"
        ? []
        : slots.flatMap((s) => (s.version ? [[s.position, s.version.questionId]] : [])),
    );
    // Each full reshuffle uses a new seed, and the seed is stored so it can be repeated.
    const seed = mode === "all" ? `${testId}:${lock}` : draft.seed;
    const chosen = selectQuestions(
      slots.map(ruleOf),
      await candidatesFor(tx, batch, draft.blueprint, testId),
      seed,
      kept,
    );
    const open = slots.filter((s) => !kept.has(s.position));
    if (open.length > 0) {
      await tx.db
        .update(testQuestion)
        .set({ questionVersionId: null, overrideReason: "" })
        .where(
          inArray(
            testQuestion.id,
            open.map((s) => s.id),
          ),
        );
    }
    for (const slot of open) {
      const pick = chosen.get(slot.position);
      if (pick) {
        await tx.db
          .update(testQuestion)
          .set({ questionVersionId: pick.versionId })
          .where(eq(testQuestion.id, slot.id));
      }
    }
    await tx.db.update(testRevision).set({ seed }).where(eq(testRevision.id, draft.id));
    await audit(tx, "test.selected", "test", testId, {
      mode,
      filled: chosen.size,
      open: open.length,
    });
  });
}

export async function changeRevision(ctx: Ctx, revisionId: string, change: RevisionChange) {
  return inTx(ctx, async (tx) => {
    const { revision, batch } = await openDraft(tx, revisionId, change.lock);
    if (change.op === "details") {
      assertPrintable({ title: change.title }, "plain");
      assertPrintable({ instructions: change.instructions }, "rich");
      const { title, instructions, testDate, durationMinutes } = change;
      await tx.db
        .update(testRevision)
        .set({ title, instructions, testDate, durationMinutes })
        .where(eq(testRevision.id, revisionId));
      return;
    }
    const slots = await getSlots(tx, revisionId);
    const slot = slots.find((s) => s.id === change.slotId);
    if (!slot) throw notFound("Question slot");

    if (change.op === "move") {
      const other = slots.find(
        (s) => s.position === slot.position + (change.direction === "up" ? -1 : 1),
      );
      if (!other || other.sectionIndex !== slot.sectionIndex) {
        throw invalid("A question can move only inside its section.");
      }
      const put = (id: string, position: number) =>
        tx.db.update(testQuestion).set({ position }).where(eq(testQuestion.id, id));
      await put(slot.id, -1);
      await put(other.id, slot.position);
      await put(slot.id, other.position);
      return;
    }

    const [version] = await approvedVersions(tx, {
      subjectId: batch.subjectId,
      versionIds: [change.versionId],
    });
    if (!version) throw invalid("Only the current approved version of a question can be used.");
    if (slots.some((s) => s.id !== slot.id && s.version?.questionId === version.questionId)) {
      throw conflict("This question is already in the paper.");
    }
    const breaks = ruleBreaks(ruleOf(slot), toCandidate(version));
    if (breaks.includes("marks")) {
      throw invalid(`This slot needs a ${slot.maxMarks}-mark question.`);
    }
    if (breaks.length > 0 && !change.reason) {
      throw invalid(`This question does not match the blueprint (${breaks.join(", ")}).`, {
        reason: "Give a reason to use it anyway.",
      });
    }
    await tx.db
      .update(testQuestion)
      .set({
        questionVersionId: version.id,
        overrideReason: breaks.length > 0 ? change.reason : "",
      })
      .where(eq(testQuestion.id, slot.id));
    await audit(
      tx,
      breaks.length > 0 ? "test.override" : "test.replaced",
      "test",
      revision.testId,
      {
        position: slot.position,
        ...(breaks.length > 0 ? { breaks: breaks.join(","), reason: change.reason } : {}),
      },
    );
  });
}

/** Everything that stops a paper from being approved. */
export function paperProblems(revision: TestRevision, slots: PaperSlot[]): string[] {
  const problems: string[] = [];
  const empty = slots.filter((s) => !s.version);
  if (empty.length > 0) {
    problems.push(
      `${empty.length === 1 ? "Question" : "Questions"} ${empty.map((s) => s.position).join(", ")} ${empty.length === 1 ? "is" : "are"} not filled.`,
    );
  }
  const filled = slots.filter((s) => s.version);
  const total = filled.reduce((n, s) => n + toUnits(s.version!.marks), 0);
  if (empty.length === 0 && total !== toUnits(revision.totalMarks)) {
    problems.push(
      `Questions add to ${fromUnits(total)}, not ${formatMarks(revision.totalMarks)} marks.`,
    );
  }
  if (new Set(filled.map((s) => s.version!.questionId)).size !== filled.length) {
    problems.push("A question appears twice.");
  }
  for (const s of filled) {
    if (s.version!.state !== "approved" || Object.keys(questionProblems(s.version!)).length > 0) {
      problems.push(`Question ${s.position} is not an approved question.`);
    }
    if (toUnits(s.version!.marks) !== toUnits(s.maxMarks)) {
      problems.push(`Question ${s.position} does not have ${s.maxMarks} marks.`);
    }
    if (s.breaks.length > 0 && !s.overrideReason) {
      problems.push(`Question ${s.position} does not match the blueprint and has no reason.`);
    }
  }
  return problems;
}

export async function approveRevision(ctx: Ctx, revisionId: string, lock: number) {
  return inTx(ctx, async (tx) => {
    const { revision } = await openDraft(tx, revisionId, lock);
    const problems = paperProblems(revision, await getSlots(tx, revisionId));
    if (problems.length > 0) throw conflict(problems.join(" "));
    await tx.db
      .update(testRevision)
      .set({ state: "approved", approvedBy: tx.userId, approvedAt: new Date() })
      .where(eq(testRevision.id, revisionId));
    await audit(tx, "test.approved", "test", revision.testId, { revision: revision.revision });
  });
}

/** Copies the newest approved paper into a new draft. The approved one is untouched. */
export async function cloneRevision(ctx: Ctx, testId: string) {
  requirePermission(ctx, "tests.write");
  return inTx(ctx, async (tx) => {
    await getTest(tx, testId);
    await tx.db.select({ id: test.id }).from(test).where(eq(test.id, testId)).for("update");
    const { revisions } = await getTest(tx, testId);
    const latest = revisions[0]!;
    if (latest.state === "draft") throw conflict("A draft revision is already open.");
    const slots = await tx.db
      .select()
      .from(testQuestion)
      .where(eq(testQuestion.revisionId, latest.id));
    const { id: _id, createdAt: _created, updatedAt: _updated, ...content } = latest;
    const [copy] = await tx.db
      .insert(testRevision)
      .values({
        ...content,
        revision: latest.revision + 1,
        state: "draft",
        lock: 1,
        approvedAt: null,
        approvedBy: null,
      })
      .returning({ id: testRevision.id });
    await tx.db
      .insert(testQuestion)
      .values(slots.map(({ id: _slotId, ...s }) => ({ ...s, revisionId: copy!.id })));
    await audit(tx, "test.revised", "test", testId, { revision: latest.revision + 1 });
    return copy!.id;
  });
}

/** Deletes the open draft. A test that was never approved is deleted with it. */
export async function deleteDraftRevision(ctx: Ctx, revisionId: string, lock: number) {
  return inTx(ctx, async (tx) => {
    const { revision } = await openDraft(tx, revisionId, lock);
    const only = revision.revision === 1;
    if (only) await tx.db.delete(test).where(eq(test.id, revision.testId));
    else await tx.db.delete(testRevision).where(eq(testRevision.id, revisionId));
    await audit(tx, "test.draft_deleted", "test", revision.testId, { revision: revision.revision });
    return { testRemains: !only };
  });
}

async function requireTemplate(ctx: Ctx, templateId: string) {
  const [row] = await ctx.db
    .select()
    .from(testTemplate)
    .where(and(eq(testTemplate.id, templateId), eq(testTemplate.orgId, ctx.orgId)));
  if (!row) throw notFound("Template");
  return row;
}

export async function listTemplates(ctx: Ctx) {
  requirePermission(ctx, "tests.read");
  return ctx.db
    .select()
    .from(testTemplate)
    .where(eq(testTemplate.orgId, ctx.orgId))
    .orderBy(testTemplate.title);
}

/** Saving under an existing name updates that template and raises its version. */
export async function saveTemplate(
  ctx: Ctx,
  input: { subjectId: string; title: string; durationMinutes: number; blueprint: Blueprint },
) {
  requirePermission(ctx, "tests.write");
  await requireSubject(ctx, input.subjectId);
  await requireTopics(ctx, input.subjectId, input.blueprint.topicIds);
  const problems = blueprintProblems(input.blueprint);
  if (problems.length > 0) throw invalid(problems.join(" "));
  const [row] = await ctx.db
    .insert(testTemplate)
    .values({ orgId: ctx.orgId, ...input })
    .onConflictDoUpdate({
      target: [testTemplate.orgId, testTemplate.subjectId, testTemplate.title],
      set: {
        blueprint: input.blueprint,
        durationMinutes: input.durationMinutes,
        version: sql`${testTemplate.version} + 1`,
        updatedAt: new Date(),
      },
    })
    .returning();
  await audit(ctx, "template.saved", "template", row!.id, { version: row!.version });
  return row!;
}

export async function deleteTemplate(ctx: Ctx, templateId: string) {
  requirePermission(ctx, "org.manage");
  await requireTemplate(ctx, templateId);
  await ctx.db.delete(testTemplate).where(eq(testTemplate.id, templateId));
  await audit(ctx, "template.deleted", "template", templateId);
}
