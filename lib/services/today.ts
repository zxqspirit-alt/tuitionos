import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { can, type Ctx } from "../auth/permissions";
import * as s from "../db/schema";
import { today } from "../i18n/format";
import { getResults } from "./results";
import { batchScope } from "./shared";
import { listTests } from "./tests";

export type Task = {
  count: number;
  label: string;
  text: string;
  action: string;
  href: string;
  urgent: boolean;
};

/** Everything on the Today screen is counted from stored records. */
export async function getToday(ctx: Ctx) {
  const tasks: Task[] = [];
  const [waiting] = await ctx.db
    .select({
      n: sql<number>`count(*)::int`,
      id: sql<string>`min(${s.questionVersion.questionId}::text)`,
    })
    .from(s.questionVersion)
    .where(
      and(
        eq(s.questionVersion.orgId, ctx.orgId),
        eq(s.questionVersion.state, "review"),
        ctx.role === "staff" ? eq(s.questionVersion.createdBy, ctx.userId) : undefined,
      ),
    );
  const { items: tests } = await listTests(ctx);
  if (can(ctx.role, "tests.write")) {
    for (const test of tests.filter((t) => t.state === "draft")) {
      tasks.push({
        count: test.empty || 1,
        label:
          test.empty === 0
            ? "Paper ready to check"
            : `Empty ${test.empty === 1 ? "slot" : "slots"} in a test`,
        text: `${test.title}, ${test.batch}`,
        action: "Open test",
        href: `/tests/${test.id}/editor`,
        urgent: test.empty > 0,
      });
    }
  }
  if (can(ctx.role, "results.use")) {
    for (const test of tests.filter((t) => t.sheet === "draft")) {
      const results = await getResults(ctx, test.id);
      if (!("slots" in results)) continue;
      const open = results.students.filter((x) => x.total.missing > 0);
      const missing = open.reduce((n, x) => n + x.total.missing, 0);
      tasks.push({
        count: missing,
        label:
          missing === 0
            ? "Marks ready to verify"
            : `${missing === 1 ? "Mark" : "Marks"} still missing`,
        text: `${test.title}${missing === 0 ? "" : `, for ${open.length > 3 ? `${open.length} students` : open.map((x) => x.code).join(", ")}`}`,
        action: missing === 0 ? "Verify marks" : "Enter marks",
        href: `/results/${test.id}`,
        urgent: missing > 0,
      });
    }
  }
  if (waiting!.n > 0) {
    const reviewer = can(ctx.role, "bank.review");
    tasks.push({
      count: waiting!.n,
      label: `${waiting!.n === 1 ? "Question" : "Questions"} waiting for review`,
      text: reviewer
        ? "Approve or return them."
        : "An owner or reviewer will approve or return them.",
      action: reviewer ? "Review" : "View",
      href: waiting!.n === 1 ? `/bank/${waiting!.id}` : "/bank?state=review",
      urgent: false,
    });
  }

  const upcoming = await ctx.db
    .select({
      id: s.test.id,
      title: s.testRevision.title,
      testDate: s.testRevision.testDate,
      state: s.testRevision.state,
      batch: s.classBatch.label,
      totalMarks: s.testRevision.totalMarks,
    })
    .from(s.test)
    .innerJoin(s.classBatch, eq(s.classBatch.id, s.test.batchId))
    .innerJoin(s.testRevision, eq(s.testRevision.testId, s.test.id))
    .where(
      and(
        batchScope(ctx),
        gte(s.testRevision.testDate, today()),
        eq(
          s.testRevision.revision,
          sql`(select max(r.revision) from ${s.testRevision} r where r.test_id = ${s.test.id})`,
        ),
      ),
    )
    .orderBy(asc(s.testRevision.testDate))
    .limit(5);

  const [papers, sheets] = await Promise.all([
    ctx.db
      .select({
        id: s.test.id,
        title: s.testRevision.title,
        revision: s.testRevision.revision,
        at: s.testRevision.approvedAt,
      })
      .from(s.testRevision)
      .innerJoin(s.test, eq(s.test.id, s.testRevision.testId))
      .innerJoin(s.classBatch, eq(s.classBatch.id, s.test.batchId))
      .where(and(batchScope(ctx), eq(s.testRevision.state, "approved")))
      .orderBy(desc(s.testRevision.approvedAt))
      .limit(5),
    can(ctx.role, "revision.use")
      ? ctx.db
          .select({
            id: s.worksheet.id,
            title: s.worksheet.title,
            revision: s.worksheet.revision,
            at: s.worksheet.approvedAt,
          })
          .from(s.worksheet)
          .innerJoin(s.classBatch, eq(s.classBatch.id, s.worksheet.batchId))
          .where(and(batchScope(ctx), eq(s.worksheet.state, "approved")))
          .orderBy(desc(s.worksheet.approvedAt))
          .limit(5)
      : [],
  ]);
  const documents = [
    ...papers.map((p) => ({ ...p, kind: "Paper and answer key", href: `/tests/${p.id}/preview` })),
    ...sheets.map((w) => ({ ...w, kind: "Worksheet", href: `/revision/${w.id}` })),
  ]
    .sort((a, b) => b.at!.getTime() - a.at!.getTime())
    .slice(0, 5);
  return { tasks, upcoming, documents };
}
