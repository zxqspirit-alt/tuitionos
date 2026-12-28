import { and, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { audit } from "../audit/audit";
import { type Ctx, type Role, requirePermission } from "../auth/permissions";
import * as s from "../db/schema";
import { conflict, invalid, notFound } from "../http/errors";
import { assertPrintable } from "../pdf/printable";
import { catalogue, inTx, PAGE_SIZE, requireBatch, requireSubject, requireTopics } from "./shared";

const isUnique = (error: unknown): boolean => {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
};
async function insertUnique<T>(run: () => Promise<T>, message: string): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isUnique(error)) throw conflict(message);
    throw error;
  }
}

export async function getSettings(ctx: Ctx) {
  requirePermission(ctx, "org.manage");
  const [[org], lists, codes, members, templates] = await Promise.all([
    ctx.db.select().from(s.organization).where(eq(s.organization.id, ctx.orgId)),
    catalogue(ctx),
    ctx.db
      .select()
      .from(s.studentCode)
      .where(eq(s.studentCode.orgId, ctx.orgId))
      .orderBy(s.studentCode.code),
    ctx.db
      .select({
        id: s.membership.id,
        userId: s.user.id,
        name: s.user.name,
        email: s.user.email,
        role: s.membership.role,
        active: s.membership.active,
      })
      .from(s.membership)
      .innerJoin(s.user, eq(s.user.id, s.membership.userId))
      .where(eq(s.membership.orgId, ctx.orgId))
      .orderBy(s.user.name),
    ctx.db
      .select()
      .from(s.testTemplate)
      .where(eq(s.testTemplate.orgId, ctx.orgId))
      .orderBy(s.testTemplate.title),
  ]);
  return { org: org!, ...lists, codes, members, templates };
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;

export async function updateOrg(
  ctx: Ctx,
  input: { name: string; paperFooter: string; revisionThreshold: number; retentionDays: number },
) {
  requirePermission(ctx, "org.manage");
  assertPrintable({ name: input.name, paperFooter: input.paperFooter }, "plain");
  await ctx.db.update(s.organization).set(input).where(eq(s.organization.id, ctx.orgId));
  await audit(ctx, "settings.saved", "organization", ctx.orgId);
}

export async function addSubject(
  ctx: Ctx,
  input: { grade: number; name: string; medium: string; syllabusLabel: string },
) {
  requirePermission(ctx, "org.manage");
  assertPrintable({ name: input.name, medium: input.medium }, "plain");
  const [row] = await insertUnique(
    () =>
      ctx.db
        .insert(s.subject)
        .values({ ...input, orgId: ctx.orgId })
        .returning({ id: s.subject.id }),
    "This subject already exists for that class and medium.",
  );
  await audit(ctx, "subject.added", "subject", row!.id);
  return row!.id;
}

export async function addTopic(
  ctx: Ctx,
  input: { subjectId: string; name: string; parentTopicId: string | null },
) {
  requirePermission(ctx, "org.manage");
  await requireSubject(ctx, input.subjectId);
  const topics = await requireTopics(
    ctx,
    input.subjectId,
    input.parentTopicId ? [input.parentTopicId] : [],
  );
  assertPrintable({ name: input.name }, "plain");
  const [row] = await insertUnique(
    () =>
      ctx.db
        .insert(s.topic)
        .values({ ...input, orgId: ctx.orgId, position: topics.length + 1 })
        .returning({ id: s.topic.id }),
    "This topic already exists.",
  );
  await audit(ctx, "topic.added", "topic", row!.id);
  return row!.id;
}

async function requireTeacher(ctx: Ctx, userId: string) {
  const [row] = await ctx.db
    .select({ role: s.membership.role })
    .from(s.membership)
    .where(
      and(
        eq(s.membership.orgId, ctx.orgId),
        eq(s.membership.userId, userId),
        eq(s.membership.active, true),
        inArray(s.membership.role, ["owner", "staff"]),
      ),
    );
  if (!row) throw invalid("Choose an active teacher or owner.", { teacherId: "Choose a teacher." });
}

export async function addBatch(
  ctx: Ctx,
  input: { label: string; subjectId: string; teacherId: string },
) {
  requirePermission(ctx, "org.manage");
  await requireSubject(ctx, input.subjectId);
  await requireTeacher(ctx, input.teacherId);
  assertPrintable({ label: input.label }, "plain");
  const [row] = await insertUnique(
    () =>
      ctx.db
        .insert(s.classBatch)
        .values({ ...input, orgId: ctx.orgId })
        .returning({ id: s.classBatch.id }),
    "A batch with this name already exists.",
  );
  await audit(ctx, "batch.added", "batch", row!.id);
  return row!.id;
}

export async function assignBatch(ctx: Ctx, batchId: string, teacherId: string) {
  requirePermission(ctx, "org.manage");
  await requireBatch(ctx, batchId);
  await requireTeacher(ctx, teacherId);
  await ctx.db.update(s.classBatch).set({ teacherId }).where(eq(s.classBatch.id, batchId));
  await audit(ctx, "batch.assigned", "batch", batchId);
}

export async function addCode(ctx: Ctx, input: { batchId: string; code: string }) {
  requirePermission(ctx, "org.manage");
  await requireBatch(ctx, input.batchId);
  const [row] = await insertUnique(
    () =>
      ctx.db
        .insert(s.studentCode)
        .values({ ...input, orgId: ctx.orgId })
        .returning({ id: s.studentCode.id }),
    "This code is already in use.",
  );
  await audit(ctx, "code.added", "student_code", row!.id);
  return row!.id;
}

const ownCode = (ctx: Ctx, codeId: string) =>
  and(eq(s.studentCode.id, codeId), eq(s.studentCode.orgId, ctx.orgId));

export async function setCodeActive(ctx: Ctx, codeId: string, active: boolean) {
  requirePermission(ctx, "org.manage");
  const rows = await ctx.db
    .update(s.studentCode)
    .set({ active })
    .where(ownCode(ctx, codeId))
    .returning({ id: s.studentCode.id });
  if (rows.length === 0) throw notFound("Student code");
  await audit(ctx, active ? "code.activated" : "code.deactivated", "student_code", codeId);
}

/** Permanently removes the code and every mark stored under it. */
export async function deleteCode(ctx: Ctx, codeId: string) {
  requirePermission(ctx, "org.manage");
  await inTx(ctx, async (tx) => {
    const rows = await tx.db
      .delete(s.studentCode)
      .where(ownCode(tx, codeId))
      .returning({ id: s.studentCode.id });
    if (rows.length === 0) throw notFound("Student code");
    await audit(tx, "code.deleted", "student_code", codeId);
  });
}

export async function updateMember(
  ctx: Ctx,
  memberId: string,
  input: { role: Role; active: boolean },
) {
  requirePermission(ctx, "org.manage");
  await inTx(ctx, async (tx) => {
    const members = await tx.db
      .select()
      .from(s.membership)
      .where(eq(s.membership.orgId, tx.orgId))
      .for("update");
    const member = members.find((m) => m.id === memberId);
    if (!member) throw notFound("Team member");
    const owners = members.filter((m) =>
      m.id === memberId ? input.role === "owner" && input.active : m.role === "owner" && m.active,
    );
    if (owners.length === 0) throw conflict("The institute needs at least one active owner.");
    await tx.db.update(s.membership).set(input).where(eq(s.membership.id, memberId));
    await audit(tx, "member.changed", "membership", memberId, {
      role: input.role,
      active: input.active ? 1 : 0,
    });
  });
}

const expiredSheets = async (ctx: Ctx) => {
  const [org] = await ctx.db.select().from(s.organization).where(eq(s.organization.id, ctx.orgId));
  return ctx.db
    .select({ id: s.resultSheet.id })
    .from(s.resultSheet)
    .innerJoin(s.testRevision, eq(s.testRevision.id, s.resultSheet.revisionId))
    .where(
      and(
        eq(s.resultSheet.orgId, ctx.orgId),
        lt(s.testRevision.testDate, sql`(current_date - ${org!.retentionDays}::int)`),
      ),
    );
};

export async function countExpired(ctx: Ctx): Promise<number> {
  requirePermission(ctx, "org.manage");
  return (await expiredSheets(ctx)).length;
}

/** Deletes marks for tests older than the retention period. Papers stay. Never runs by itself. */
export async function purgeExpired(ctx: Ctx): Promise<number> {
  requirePermission(ctx, "org.manage");
  return inTx(ctx, async (tx) => {
    const ids = (await expiredSheets(tx)).map((r) => r.id);
    if (ids.length > 0) await tx.db.delete(s.resultSheet).where(inArray(s.resultSheet.id, ids));
    await audit(tx, "results.purged", "organization", tx.orgId, { sheets: ids.length });
    return ids.length;
  });
}

/** Everything the institute owns, without passwords, sessions or email addresses. */
export async function exportAll(ctx: Ctx) {
  requirePermission(ctx, "org.manage");
  const tables = {
    subjects: s.subject,
    topics: s.topic,
    batches: s.classBatch,
    studentCodes: s.studentCode,
    questions: s.question,
    questionVersions: s.questionVersion,
    templates: s.testTemplate,
    tests: s.test,
    testRevisions: s.testRevision,
    testQuestions: s.testQuestion,
    resultSheets: s.resultSheet,
    resultItems: s.resultItem,
    worksheets: s.worksheet,
    worksheetQuestions: s.worksheetQuestion,
    activity: s.auditEvent,
  };
  const data: Record<string, unknown> = {};
  for (const [name, table] of Object.entries(tables)) {
    data[name] = await ctx.db.select().from(table).where(eq(table.orgId, ctx.orgId));
  }
  const { org, members } = await getSettings(ctx);
  await audit(ctx, "institute.exported", "organization", ctx.orgId);
  return {
    exportedAt: new Date().toISOString(),
    organization: org,
    members: members.map(({ id, userId, name, email, role, active }) => ({
      id,
      userId,
      name,
      email,
      role,
      active,
    })),
    ...data,
  };
}

export async function listActivity(ctx: Ctx, page = 1) {
  requirePermission(ctx, "org.manage");
  const where = eq(s.auditEvent.orgId, ctx.orgId);
  const current = Math.max(1, page);
  const [items, [total]] = await Promise.all([
    ctx.db
      .select({
        id: s.auditEvent.id,
        action: s.auditEvent.action,
        detail: s.auditEvent.detail,
        at: s.auditEvent.createdAt,
        actor: s.user.name,
      })
      .from(s.auditEvent)
      .innerJoin(s.user, eq(s.user.id, s.auditEvent.actorId))
      .where(where)
      .orderBy(desc(s.auditEvent.id))
      .limit(PAGE_SIZE)
      .offset((current - 1) * PAGE_SIZE),
    ctx.db.select({ n: count() }).from(s.auditEvent).where(where),
  ]);
  return {
    items,
    page: current,
    total: total!.n,
    pages: Math.max(1, Math.ceil(total!.n / PAGE_SIZE)),
  };
}
