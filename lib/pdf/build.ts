import { eq } from "drizzle-orm";
import { audit } from "../audit/audit";
import type { Ctx } from "../auth/permissions";
import { organization, type questionVersion } from "../db/schema";
import { formatMarks, fromUnits, toUnits } from "../domain/marks";
import { conflict } from "../http/errors";
import { formatDate } from "../i18n/format";
import { getRevision, type Paper } from "../services/tests";
import { getWorksheet, type WorksheetDetail } from "../services/worksheets";
import { type PrintDocument, type PrintQuestion, renderKey, renderPaper } from "./documents";

const toPrint = (
  v: typeof questionVersion.$inferSelect,
  number: number,
  section: string | null,
): PrintQuestion => ({
  number,
  section,
  type: v.type,
  prompt: v.prompt,
  options: v.options,
  correctOption: v.correctOption,
  answer: v.answer,
  solution: v.solution,
  rubric: v.rubric,
  marks: formatMarks(v.marks),
  diagramId: v.diagramId,
});

async function requireOrg(ctx: Ctx) {
  const [org] = await ctx.db.select().from(organization).where(eq(organization.id, ctx.orgId));
  return org!;
}

export async function paperDocument(ctx: Ctx, paper: Paper): Promise<PrintDocument> {
  const org = await requireOrg(ctx);
  const { revision, slots, subject, batch } = paper;
  const total = formatMarks(revision.totalMarks);
  return {
    organization: org.name,
    title: revision.title,
    subtitle: `Class ${subject.grade} ${subject.name} (${batch.label})`,
    facts: [
      `Date: ${formatDate(revision.testDate)}`,
      `Time: ${revision.durationMinutes} minutes`,
      `Maximum marks: ${total}`,
    ],
    instructions: revision.instructions,
    sections: revision.blueprint.sections.map((s) => ({
      title: s.title,
      note: `${s.count} × ${formatMarks(s.marksEach)} = ${fromUnits(s.count * toUnits(s.marksEach))} marks`,
    })),
    questions: slots
      .filter((s) => s.version)
      .map((s) =>
        toPrint(s.version!, s.position, revision.blueprint.sections[s.sectionIndex]!.title),
      ),
    totalMarks: total,
    footer: [org.paperFooter, `Revision ${revision.revision}`, `Ref ${revision.id.slice(0, 8)}`]
      .filter(Boolean)
      .join("  |  "),
    draft: revision.state !== "approved",
  };
}

export async function worksheetDocument(ctx: Ctx, detail: WorksheetDetail): Promise<PrintDocument> {
  const org = await requireOrg(ctx);
  const { worksheet: w, questions, subject, batch } = detail;
  const total = fromUnits(questions.reduce((n, q) => n + toUnits(q.version.marks), 0));
  return {
    organization: org.name,
    title: w.title,
    subtitle: `Class ${subject.grade} ${subject.name} (${batch.label})`,
    facts: [
      `Practice worksheet`,
      `${questions.length} ${questions.length === 1 ? "question" : "questions"}`,
      `${total} ${total === "1" ? "mark" : "marks"}`,
    ],
    instructions: w.instructions,
    sections: [],
    questions: questions.map((q) => toPrint(q.version, q.position, null)),
    totalMarks: total,
    footer: [
      org.paperFooter,
      `Revision ${w.revision}`,
      w.approvedAt ? `Approved ${formatDate(w.approvedAt)}` : "",
      `Ref ${w.id.slice(0, 8)}`,
    ]
      .filter(Boolean)
      .join("  |  "),
    draft: w.state !== "approved",
  };
}

const fileName = (title: string, revision: number, part: string) =>
  `${title.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "document"}-r${revision}-${part}.pdf`;

/** Official exports need an approved revision. `draft-paper` is stamped and is for checking only. */
export async function paperPdf(
  ctx: Ctx,
  revisionId: string,
  part: "paper" | "key" | "draft-paper",
) {
  const paper = await getRevision(ctx, revisionId);
  if (part !== "draft-paper" && paper.revision.state !== "approved") {
    throw conflict("Approve this paper before exporting it.");
  }
  const document = await paperDocument(ctx, paper);
  const { pdf } = await (part === "key" ? renderKey : renderPaper)(ctx, document);
  await audit(ctx, "paper.exported", "test", paper.test.id, {
    part,
    revision: paper.revision.revision,
  });
  return { pdf, name: fileName(paper.revision.title, paper.revision.revision, part) };
}

export async function worksheetPdf(ctx: Ctx, worksheetId: string, part: "worksheet" | "answers") {
  const detail = await getWorksheet(ctx, worksheetId);
  if (detail.worksheet.state !== "approved") {
    throw conflict("Approve this worksheet before exporting it.");
  }
  const document = await worksheetDocument(ctx, detail);
  const { pdf } = await (part === "answers" ? renderKey : renderPaper)(ctx, document);
  await audit(ctx, "worksheet.exported", "worksheet", worksheetId, { part });
  return { pdf, name: fileName(detail.worksheet.title, detail.worksheet.revision, part) };
}

/** Real page numbers for the on-screen preview, taken from the PDF layout itself. */
export async function pageBreaks(ctx: Ctx, document: PrintDocument) {
  const { pageOf, pages } = await renderPaper(ctx, document);
  return { pageOf, pages };
}
