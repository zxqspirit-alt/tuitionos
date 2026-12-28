import fs from "node:fs/promises";
import path from "node:path";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import type { Ctx, Role } from "../auth/permissions";
import type { Db } from "../db/client";
import { newId, withRepeatableIds } from "../db/ids";
import * as s from "../db/schema";
import type { Blueprint } from "../domain/blueprint";
import { fromUnits, toUnits } from "../domain/marks";
import { today } from "../i18n/format";
import { saveImage } from "../services/assets";
import {
  approvedVersions,
  createQuestion,
  getQuestion,
  reviewVersion,
  submitForReview,
} from "../services/questions";
import { getResults, saveResults } from "../services/results";
import { approveRevision, createTest, getTest, saveTemplate } from "../services/tests";
import { approveWorksheet, createWorksheet } from "../services/worksheets";
import { DEMO_LOGINS, DEMO_PASSWORD, OTHER_LOGIN } from "./logins";
import { DEMO_DRAFT, DEMO_QUESTIONS, DEMO_WAITING, type DemoQuestion, TOPICS } from "./questions";

const dayFrom = (start: string, days: number) => {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** The 40-mark pattern from the playbook: 10 × 1, 5 × 2 and 4 × 5. */
export function demoBlueprint(topicIds: string[]): Blueprint {
  const counts = (n: number[]) => Object.fromEntries(topicIds.map((id, i) => [id, n[i]!]));
  return {
    targetMarks: "40",
    topicIds,
    avoidRepeats: false,
    sections: [
      {
        title: "A",
        count: 10,
        marksEach: "1",
        types: ["mcq"],
        difficulties: [],
        topicCounts: counts([4, 3, 3]),
      },
      {
        title: "B",
        count: 5,
        marksEach: "2",
        types: ["short"],
        difficulties: [],
        topicCounts: counts([2, 2, 1]),
      },
      {
        title: "C",
        count: 4,
        marksEach: "5",
        types: ["long"],
        difficulties: [],
        topicCounts: counts([1, 1, 1]),
      },
    ],
  };
}

async function addUser(
  db: Db,
  orgId: string,
  login: { email: string; name: string; role: Role },
): Promise<Ctx> {
  const userId = newId();
  await db
    .insert(s.user)
    .values({ id: userId, name: login.name, email: login.email, emailVerified: true });
  await db.insert(s.account).values({
    id: newId(),
    accountId: userId,
    providerId: "credential",
    userId,
    password: await hashPassword(DEMO_PASSWORD),
  });
  await db.insert(s.membership).values({ orgId, userId, role: login.role });
  return { db, orgId, userId, role: login.role };
}

async function addClass(
  db: Db,
  orgId: string,
  topics: readonly string[],
  batches: { label: string; teacher: Ctx; codes: string[] }[],
) {
  const [subject] = await db
    .insert(s.subject)
    .values({
      orgId,
      grade: 9,
      name: "Maths",
      medium: "English",
      syllabusLabel: "Teacher's own topic list",
    })
    .returning();
  const topicRows = await db
    .insert(s.topic)
    .values(topics.map((name, i) => ({ orgId, subjectId: subject!.id, name, position: i + 1 })))
    .returning();
  const batchIds: string[] = [];
  for (const b of batches) {
    const [row] = await db
      .insert(s.classBatch)
      .values({ orgId, label: b.label, subjectId: subject!.id, teacherId: b.teacher.userId })
      .returning();
    await db
      .insert(s.studentCode)
      .values(b.codes.map((code) => ({ orgId, batchId: row!.id, code })));
    batchIds.push(row!.id);
  }
  return { subjectId: subject!.id, topicIds: topicRows.map((t) => t.id), batchIds };
}

async function addQuestion(
  author: Ctx,
  subjectId: string,
  topicId: string,
  q: DemoQuestion,
  reviewer: Ctx | null,
  submit = true,
) {
  let diagramId: string | null = null;
  if (q.diagram) {
    const file = path.join(
      /* turbopackIgnore: true */ process.cwd(),
      "assets",
      "demo",
      q.diagram.file,
    );
    diagramId = await saveImage(author, await fs.readFile(file));
  }
  const id = await createQuestion(author, {
    subjectId,
    topicId,
    type: q.options ? "mcq" : q.marks === "5" ? "long" : "short",
    difficulty: q.difficulty,
    prompt: q.prompt,
    options: q.options ?? [],
    correctOption: q.correct ?? null,
    answer: q.answer ?? "",
    solution: q.solution ?? "",
    rubric: q.rubric ?? [],
    marks: q.marks,
    source: "Written for the TuitionOS demo",
    sourcePermission: "Original demo content",
    diagramId,
    diagramAlt: q.diagram?.alt ?? "",
  });
  if (!submit) return;
  const versionId = (await getQuestion(author, id)).versions[0]!.id;
  await submitForReview(author, versionId);
  if (reviewer) {
    await reviewVersion(reviewer, versionId, {
      decision: "approve",
      note: "Demo-only review flag",
    });
  }
}

const code = (prefix: string, from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}-${String(from + i).padStart(2, "0")}`);

/** Made-up marks: stronger in number work, weaker in triangles. MSC-06 is absent, MSC-07 unfinished. */
function demoMark(
  student: number,
  slot: { position: number; maxMarks: string },
  topicIndex: number,
): string {
  if (student === 5) return "AB";
  if (student === 6 && slot.position > 16) return "";
  const max = toUnits(slot.maxMarks);
  const roll = (student * 37 + slot.position * 53 + topicIndex * 11) % 100;
  const share = Math.min(100, Math.max(0, [92, 74, 38][topicIndex]! + (roll % 41) - 20));
  if (max === 100) return share >= 50 ? "1" : "0";
  return fromUnits(Math.round((max * share) / 100 / 50) * 50);
}

export async function seedDemo(db: Db): Promise<void> {
  await withRepeatableIds("tuitionos-demo", async () => {
    const date = process.env.SEED_DATE || today();
    const [maple] = await db
      .insert(s.organization)
      .values({ name: "Maple Study Centre", paperFooter: "Fictional demo content" })
      .returning();
    const [owner, teacher, reviewer, second] = await (async () => {
      const list: Ctx[] = [];
      for (const login of DEMO_LOGINS) list.push(await addUser(db, maple!.id, login));
      return list as [Ctx, Ctx, Ctx, Ctx];
    })();
    const { subjectId, topicIds, batchIds } = await addClass(db, maple!.id, TOPICS, [
      { label: "Class 9 A", teacher, codes: code("MSC", 1, 8) },
      { label: "Class 9 B", teacher: second, codes: code("MSC", 21, 4) },
    ]);
    const topicOf = (q: DemoQuestion) => topicIds[TOPICS.indexOf(q.topic)]!;
    for (const q of DEMO_QUESTIONS) await addQuestion(teacher, subjectId, topicOf(q), q, reviewer);
    await addQuestion(teacher, subjectId, topicOf(DEMO_WAITING), DEMO_WAITING, null);
    await addQuestion(teacher, subjectId, topicOf(DEMO_DRAFT), DEMO_DRAFT, null, false);

    const blueprint = demoBlueprint(topicIds);
    const template = await saveTemplate(owner, {
      subjectId,
      title: "Chapter test, 40 marks",
      durationMinutes: 90,
      blueprint,
    });
    const instructions =
      "1. All questions are compulsory.\n2. Section A has one correct option for each question.\n3. Show your working in Sections B and C.";
    const base = { templateId: template.id, durationMinutes: 90, instructions };

    const doneId = await createTest(teacher, {
      ...base,
      batchId: batchIds[0]!,
      title: "Class 9 Maths: Chapter Test 1",
      testDate: dayFrom(date, -4),
      blueprint,
    });
    const [done] = (await getTest(teacher, doneId)).revisions;
    await approveRevision(teacher, done!.id, done!.lock);
    const results = await getResults(teacher, doneId);
    if (!("slots" in results)) throw new Error("Seed test was not approved");
    await saveResults(teacher, doneId, {
      revisionId: done!.id,
      lock: 0,
      entries: results.students.flatMap((student, i) =>
        results.slots.map((slot) => ({
          studentCodeId: student.id,
          testQuestionId: slot.id,
          value: demoMark(i, slot, topicIds.indexOf(slot.version!.topicId)),
        })),
      ),
    });

    // Asks for no repeats, so the bank runs short and the editor shows unfilled slots.
    await createTest(teacher, {
      ...base,
      batchId: batchIds[0]!,
      title: "Class 9 Maths: Chapter Test 2",
      testDate: dayFrom(date, 5),
      blueprint: { ...blueprint, avoidRepeats: true },
    });
    await createTest(second, {
      ...base,
      batchId: batchIds[1]!,
      title: "Class 9 B: First Test",
      testDate: dayFrom(date, 7),
      blueprint,
    });

    const practice = await approvedVersions(teacher, { subjectId, topicIds: [topicIds[2]!] });
    const sheetId = await createWorksheet(teacher, {
      batchId: batchIds[0]!,
      title: "Triangles: Practice 1",
      instructions: "Show your working. Ask your teacher if a step is not clear.",
      topicIds: [topicIds[2]!],
      versionIds: practice.filter((q) => q.marks !== "1").map((q) => q.id),
    });
    await approveWorksheet(teacher, sheetId);

    // A second institute, used to show and test that nothing crosses over.
    const [banyan] = await db
      .insert(s.organization)
      .values({ name: "Banyan Learning Room" })
      .returning();
    const other = await addUser(db, banyan!.id, OTHER_LOGIN);
    const room = await addClass(
      db,
      banyan!.id,
      ["Algebra"],
      [{ label: "Banyan 9", teacher: other, codes: code("BLR", 1, 2) }],
    );
    for (const q of DEMO_QUESTIONS.filter((d) => d.topic === "Polynomials").slice(0, 3)) {
      await addQuestion(other, room.subjectId, room.topicIds[0]!, q, other);
    }
    const otherTest = await createTest(other, {
      batchId: room.batchIds[0]!,
      templateId: null,
      title: "Banyan Quiz",
      instructions: "",
      testDate: dayFrom(date, 3),
      durationMinutes: 15,
      blueprint: {
        targetMarks: "3",
        topicIds: room.topicIds,
        avoidRepeats: false,
        sections: [
          { title: "A", count: 3, marksEach: "1", types: [], difficulties: [], topicCounts: {} },
        ],
      },
    });
    const [quiz] = (await getTest(other, otherTest)).revisions;
    await approveRevision(other, quiz!.id, quiz!.lock);
  });
}

export async function isEmpty(db: Db): Promise<boolean> {
  return (await db.select({ id: s.user.id }).from(s.user).limit(1)).length === 0;
}

/** True only if every institute is one the seed created, so a reset cannot wipe real work. */
export async function holdsOnlyDemoData(db: Db): Promise<boolean> {
  const emails = new Set<string>([...DEMO_LOGINS.map((l) => l.email), OTHER_LOGIN.email]);
  const users = await db.select({ email: s.user.email }).from(s.user);
  return users.every((u) => emails.has(u.email));
}

export async function clearAll(db: Db): Promise<void> {
  const orgs = await db.select({ id: s.organization.id }).from(s.organization);
  await db.transaction(async (tx) => {
    // Children first, because approved papers deliberately block deletion of their questions.
    for (const table of [
      s.resultItem,
      s.resultSheet,
      s.worksheetQuestion,
      s.worksheet,
      s.testQuestion,
      s.testRevision,
      s.test,
      s.testTemplate,
      s.questionVersion,
      s.question,
      s.asset,
      s.studentCode,
      s.classBatch,
      s.topic,
      s.subject,
      s.auditEvent,
      s.idempotencyKey,
      s.membership,
    ]) {
      await tx.delete(table);
    }
    for (const { id } of orgs) await tx.delete(s.organization).where(eq(s.organization.id, id));
    await tx.delete(s.user);
  });
}
