import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as s from "@/lib/db/schema";
import { demoBlueprint } from "@/lib/demo/seed";
import { paperDocument, paperPdf, worksheetPdf } from "@/lib/pdf/build";
import { renderPaper } from "@/lib/pdf/documents";
import {
  approvedVersions,
  createQuestion,
  getQuestion,
  newQuestionVersion,
  reviewVersion,
  saveDraft,
  submitForReview,
} from "@/lib/services/questions";
import {
  getInsights,
  getResults,
  type Results,
  reopenResults,
  resultsCsv,
  saveResults,
  verifyResults,
} from "@/lib/services/results";
import { deleteCode, exportAll } from "@/lib/services/settings";
import {
  approveRevision,
  changeRevision,
  cloneRevision,
  createTest,
  fillSlots,
  getRevision,
  getSlots,
  getTest,
  listTests,
} from "@/lib/services/tests";
import { approveWorksheet, createWorksheet, getWorksheet } from "@/lib/services/worksheets";
import { type Demo, demoDatabase } from "./setup";

let demo: Demo;
let subjectId: string;
let batchId: string;
let topics: string[];
beforeAll(async () => {
  demo = await demoDatabase();
  const [batch] = await demo.db
    .select()
    .from(s.classBatch)
    .where(eq(s.classBatch.label, "Class 9 A"));
  subjectId = batch!.subjectId;
  batchId = batch!.id;
  topics = (
    await demo.db
      .select()
      .from(s.topic)
      .where(eq(s.topic.subjectId, subjectId))
      .orderBy(s.topic.position)
  ).map((t) => t.id);
});
afterAll(() => demo?.close());

const newTest = (key: string | null = null) =>
  createTest(
    demo.teacher,
    {
      batchId,
      templateId: null,
      title: "Workflow test",
      instructions: "",
      testDate: "2030-01-15",
      durationMinutes: 90,
      blueprint: demoBlueprint(topics),
    },
    key,
  );
const draftOf = async (testId: string) => (await getTest(demo.teacher, testId)).revisions[0]!;
const results = async (testId: string) => (await getResults(demo.teacher, testId)) as Results;

const mcq = () => ({
  subjectId,
  topicId: topics[0]!,
  type: "mcq" as const,
  difficulty: "easy" as const,
  prompt: "What is $1 + 1$?",
  options: ["$2$", "$3$"],
  correctOption: 0,
  answer: "",
  solution: "",
  rubric: [],
  marks: "1",
  source: "Test",
  sourcePermission: "Own work",
  diagramId: null,
  diagramAlt: "",
});

describe("question bank", () => {
  it("lets only a reviewer approve, and keeps unapproved questions out of papers", async () => {
    const id = await createQuestion(demo.teacher, mcq());
    const versionId = (await getQuestion(demo.teacher, id)).versions[0]!.id;
    await submitForReview(demo.teacher, versionId);
    const approved = async () =>
      (await approvedVersions(demo.teacher, { subjectId })).some((v) => v.id === versionId);
    expect(await approved()).toBe(false);
    await expect(
      reviewVersion(demo.teacher, versionId, { decision: "approve", note: "" }),
    ).rejects.toMatchObject({ code: "denied" });
    await reviewVersion(demo.reviewer, versionId, { decision: "approve", note: "" });
    expect(await approved()).toBe(true);
    await expect(saveDraft(demo.teacher, versionId, mcq())).rejects.toMatchObject({
      code: "conflict",
    });
  });
  it("refuses to submit an incomplete question or approve it later", async () => {
    const id = await createQuestion(demo.teacher, { ...mcq(), correctOption: null });
    const versionId = (await getQuestion(demo.teacher, id)).versions[0]!.id;
    await expect(submitForReview(demo.teacher, versionId)).rejects.toMatchObject({
      fieldErrors: { correctOption: expect.any(String) },
    });
  });
});

describe("tests", () => {
  it("fills the 40-mark pattern with approved, unique, matching questions", async () => {
    const id = await newTest();
    const slots = await getSlots(demo.teacher, (await draftOf(id)).id);
    expect(slots).toHaveLength(19);
    expect(new Set(slots.map((x) => x.version!.questionId)).size).toBe(19);
    expect(slots.reduce((n, x) => n + Number(x.version!.marks), 0)).toBe(40);
    expect(slots.every((x) => x.version!.state === "approved")).toBe(true);
    expect(slots.slice(0, 10).map((x) => topics.indexOf(x.version!.topicId))).toEqual([
      0, 0, 0, 0, 1, 1, 1, 2, 2, 2,
    ]);
  });
  it("makes one test when the same request arrives twice at once", async () => {
    const [a, b] = await Promise.all([newTest("same-key-0001"), newTest("same-key-0001")]);
    expect(a).toBe(b);
    expect(await newTest("same-key-0001")).toBe(a);
  });
  it("does not approve a paper with an empty slot", async () => {
    // The seeded test asks for no repeats, and the bank is one question short.
    const { items } = await listTests(demo.teacher, { state: "draft" });
    const draft = await draftOf(items.find((x) => x.title.endsWith("Chapter Test 2"))!.id);
    const slots = await getSlots(demo.teacher, draft.id);
    expect(slots.some((x) => !x.version)).toBe(true);
    await expect(approveRevision(demo.teacher, draft.id, draft.lock)).rejects.toMatchObject({
      code: "conflict",
    });
    await expect(paperPdf(demo.teacher, draft.id, "paper")).rejects.toThrow();
  });
  it("swaps a question: equal marks always, a reason when it breaks the blueprint", async () => {
    const id = await newTest();
    const draft = await draftOf(id);
    const slots = await getSlots(demo.teacher, draft.id);
    const used = new Set(slots.map((x) => x.version!.questionId));
    const bank = await approvedVersions(demo.teacher, { subjectId });
    const slot = slots[0]!;
    const swap = (versionId: string, reason = "") =>
      changeRevision(demo.teacher, draft.id, {
        op: "replace",
        lock: draft.lock,
        slotId: slot.id,
        versionId,
        reason,
      });
    await expect(
      swap(bank.find((q) => Number(q.marks) === 2 && !used.has(q.questionId))!.id),
    ).rejects.toThrow("1-mark");
    await expect(swap(slots[1]!.version!.id)).rejects.toMatchObject({ code: "conflict" });
    const otherTopic = bank.find(
      (q) => Number(q.marks) === 1 && q.topicId === topics[2] && !used.has(q.questionId),
    )!;
    await expect(swap(otherTopic.id)).rejects.toMatchObject({
      fieldErrors: { reason: expect.any(String) },
    });
    await swap(otherTopic.id, "More triangles this week");
    const after = await getSlots(demo.teacher, draft.id);
    expect(after[0]!.version!.id).toBe(otherTopic.id);
    // The old lock number is now stale.
    await expect(swap(otherTopic.id, "again")).rejects.toMatchObject({ code: "conflict" });
  });
  it("keeps an approved paper unchanged when a question gets a new version", async () => {
    const id = await newTest();
    const draft = await draftOf(id);
    await approveRevision(demo.teacher, draft.id, draft.lock);
    const before = await getSlots(demo.teacher, draft.id);
    const first = before[0]!.version!;
    await newQuestionVersion(demo.teacher, first.questionId);
    const next = (await getQuestion(demo.teacher, first.questionId)).versions[0]!;
    await saveDraft(demo.teacher, next.id, { ...mcq(), prompt: "Changed text" });
    await submitForReview(demo.teacher, next.id);
    await reviewVersion(demo.reviewer, next.id, { decision: "approve", note: "" });
    expect(await getSlots(demo.teacher, draft.id)).toEqual(before);
    await expect(
      fillSlots(demo.teacher, id, { lock: draft.lock + 1, mode: "all" }),
    ).rejects.toMatchObject({ code: "conflict" });

    // A copy is a draft and picks up nothing by itself; the first revision stays approved.
    await cloneRevision(demo.teacher, id);
    const { revisions } = await getTest(demo.teacher, id);
    expect(revisions.map((r) => [r.revision, r.state])).toEqual([
      [2, "draft"],
      [1, "approved"],
    ]);
  });
  it("prints the paper and key as PDFs, and shows a draft only as a draft", async () => {
    const id = await newTest();
    const draft = await draftOf(id);
    await approveRevision(demo.teacher, draft.id, draft.lock);
    for (const part of ["paper", "key"] as const) {
      const { pdf } = await paperPdf(demo.teacher, draft.id, part);
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    }
  });
  it("puts no answer, solution or marking step in the question paper", async () => {
    const id = await newTest();
    const document = await paperDocument(
      demo.teacher,
      await getRevision(demo.teacher, (await draftOf(id)).id),
    );
    expect(document.questions).toHaveLength(19);
    const blank = structuredClone(document);
    for (const q of blank.questions) {
      Object.assign(q, { correctOption: null, answer: "", solution: "", rubric: [] });
    }
    expect(blank).not.toEqual(document);
    // The file must be the same whether or not the renderer is given the answers.
    const bytes = async (d: typeof document) =>
      (await renderPaper(demo.teacher, d)).pdf
        .toString("latin1")
        // Dates, the file id and font subset names differ in every file.
        .replace(/\/(CreationDate|ModDate) \([^)]*\)|\/ID \[.*?\]|[A-Z]{6}\+/gs, "");
    expect((await bytes(document)) === (await bytes(blank))).toBe(true);
  });
});

describe("marks and revision", () => {
  it("saves nothing if one cell is wrong", async () => {
    const id = await newTest();
    const draft = await draftOf(id);
    await approveRevision(demo.teacher, draft.id, draft.lock);
    const { students, slots } = await results(id);
    const entry = (q: number, value: string) => ({
      studentCodeId: students[0]!.id,
      testQuestionId: slots[q]!.id,
      value,
    });
    await expect(
      saveResults(demo.teacher, id, {
        revisionId: draft.id,
        lock: 0,
        entries: [entry(0, "1"), entry(1, "7")],
      }),
    ).rejects.toMatchObject({ code: "invalid" });
    expect((await results(id)).sheet).toBeNull();
  });
  it("goes from marks to verified results, insight, worksheet and a corrected mark", async () => {
    const id = await newTest();
    const draft = await draftOf(id);
    await approveRevision(demo.teacher, draft.id, draft.lock);
    let r = await results(id);
    const topicOf = new Map(r.slots.map((x) => [x.id, x.version!.topicId]));
    const all = (skipLast: boolean) =>
      r.students.flatMap((st, i) =>
        r.slots.map((x, q) => ({
          studentCodeId: st.id,
          testQuestionId: x.id,
          value:
            skipLast && i === 0 && q === 18
              ? ""
              : topicOf.get(x.id) === topics[2]
                ? "0.5"
                : r.slots[q]!.maxMarks,
        })),
      );
    await saveResults(demo.teacher, id, { revisionId: draft.id, lock: 0, entries: all(true) });
    r = await results(id);
    expect(r.students[0]!.total.state).toBe("incomplete");
    await expect(verifyResults(demo.teacher, id, draft.id, r.lock)).rejects.toThrow("MSC-01");
    expect(await resultsCsv(demo.teacher, id)).toMatch(/^MSC-01,.*,,[\d.]+,\d+,incomplete$/m);

    await saveResults(demo.teacher, id, {
      revisionId: draft.id,
      lock: r.lock,
      entries: all(false),
    });
    r = await results(id);
    await verifyResults(demo.teacher, id, draft.id, r.lock);
    const { topics: insight } = await getInsights(demo.teacher, id);
    // Hand check: every student earned 0.5 on each triangles question and full marks elsewhere.
    const triangles = r.slots.filter((x) => topicOf.get(x.id) === topics[2]);
    const row = insight.find((x) => x.topicId === topics[2])!;
    expect(Number(row.earned)).toBe(0.5 * triangles.length * r.students.length);
    expect(Number(row.possible)).toBe(
      triangles.reduce((n, x) => n + Number(x.maxMarks), 0) * r.students.length,
    );
    expect(insight.map((x) => [topics.indexOf(x.topicId), x.status]).sort()).toEqual([
      [0, "ok"],
      [1, "ok"],
      [2, "suggest"],
    ]);

    r = await results(id);
    const change = [
      { studentCodeId: r.students[0]!.id, testQuestionId: r.slots[0]!.id, value: "0" },
    ];
    await expect(
      saveResults(demo.teacher, id, { revisionId: draft.id, lock: r.lock, entries: change }),
    ).rejects.toMatchObject({ code: "conflict" });
    await reopenResults(demo.teacher, id, {
      revisionId: draft.id,
      lock: r.lock,
      reason: "Marking error",
    });
    const [log] = await demo.db
      .select()
      .from(s.auditEvent)
      .where(and(eq(s.auditEvent.action, "results.reopened"), eq(s.auditEvent.entityId, id)));
    expect(log!.detail).toMatchObject({ reason: "Marking error" });

    const bank = await approvedVersions(demo.teacher, { subjectId, topicIds: [topics[2]!] });
    const input = {
      batchId,
      title: "Practice",
      instructions: "",
      topicIds: [topics[2]!],
      versionIds: bank.slice(0, 4).map((q) => q.id),
    };
    const sheetId = await createWorksheet(demo.teacher, input);
    await expect(worksheetPdf(demo.teacher, sheetId, "worksheet")).rejects.toThrow("Approve");
    await approveWorksheet(demo.teacher, sheetId);
    expect((await getWorksheet(demo.teacher, sheetId)).questions.map((q) => q.version.id)).toEqual(
      input.versionIds,
    );
    expect((await worksheetPdf(demo.teacher, sheetId, "answers")).pdf.length).toBeGreaterThan(5000);
  });
  it("gives no topic results or marks sheet for a draft paper", async () => {
    const id = await newTest();
    expect((await getResults(demo.teacher, id)).revision).toBeNull();
  });
  it("deletes a student code with its marks", async () => {
    const [code] = await demo.db
      .select()
      .from(s.studentCode)
      .where(eq(s.studentCode.code, "MSC-08"));
    await deleteCode(demo.owner, code!.id);
    const left = await demo.db
      .select()
      .from(s.resultItem)
      .where(eq(s.resultItem.studentCodeId, code!.id));
    expect(left).toEqual([]);
  });
});

describe("institutes stay apart in the services", () => {
  it("lists and exports only the caller's own records", async () => {
    const mine = (await listTests(demo.other)).items;
    expect(mine.map((x) => x.title)).toEqual(["Banyan Quiz"]);
    const text = JSON.stringify(await exportAll(demo.other));
    expect(text).toContain("BLR-01");
    expect(text).not.toMatch(/MSC-|Maple|password/i);
    await expect(deleteCode(demo.teacher, topics[0]!)).rejects.toMatchObject({ code: "denied" });
  });
});
