import { type APIRequestContext, expect, test } from "@playwright/test";
import { data, ORIGIN, sessionFile, type Who } from "./helpers";

test.describe.configure({ mode: "serial" });

const as = {} as Record<Who | "nobody", APIRequestContext>;
/** Records of Maple Study Centre, Class 9 A. */
const id = {} as Record<
  | "test"
  | "revision"
  | "question"
  | "version"
  | "sheet"
  | "batch"
  | "subject"
  | "topic"
  | "slot"
  | "student"
  | "asset"
  | "code"
  | "member",
  string
>;

test.beforeAll(async ({ playwright }) => {
  const open = (storageState?: string) =>
    playwright.request.newContext({
      baseURL: ORIGIN,
      storageState,
      extraHTTPHeaders: { Origin: ORIGIN },
    });
  for (const who of ["owner", "teacher", "reviewer", "second", "other"] as const) {
    as[who] = await open(sessionFile(who));
  }
  as.nobody = await open();

  const tests = await data<{ items: { id: string; title: string }[] }>(as.teacher, "/api/tests");
  id.test = tests.items.find((t) => t.title.endsWith("Chapter Test 1"))!.id;
  const results = await data<{
    revision: { id: string };
    batch: { id: string; subjectId: string };
    slots: { id: string; version: { id: string; questionId: string; topicId: string } }[];
    students: { id: string }[];
  }>(as.teacher, `/api/tests/${id.test}/results`);
  id.revision = results.revision.id;
  id.batch = results.batch.id;
  id.subject = results.batch.subjectId;
  id.slot = results.slots[0]!.id;
  id.version = results.slots[0]!.version.id;
  id.question = results.slots[0]!.version.questionId;
  id.topic = results.slots[0]!.version.topicId;
  id.student = id.code = results.students[0]!.id;
  const sheets = await data<{ items: { id: string }[] }>(as.teacher, "/api/worksheets");
  id.sheet = sheets.items[0]!.id;
  const bank = await data<{ items: { diagramId: string | null }[] }>(
    as.teacher,
    `/api/approved-questions?subjectId=${id.subject}`,
  );
  id.asset = bank.items.find((q) => q.diagramId)!.diagramId!;
  // The export is a plain file, without the usual { data } wrapper.
  const everything: { members: { id: string; email: string }[] } = await (
    await as.owner.get("/api/settings/export")
  ).json();
  id.member = everything.members.find((m) => m.email === "teacher2@maple.example")!.id;
});
test.afterAll(async () => {
  for (const context of Object.values(as)) await context.dispose();
});

type Call = [method: string, url: string, body?: unknown];
const question = () => ({
  subjectId: id.subject,
  topicId: id.topic,
  type: "short",
  difficulty: "easy",
  prompt: "x",
  options: [],
  correctOption: null,
  answer: "x",
  solution: "",
  rubric: [],
  marks: "1",
  source: "x",
  sourcePermission: "x",
  diagramId: null,
  diagramAlt: "",
});
const blueprint = () => ({
  targetMarks: "1",
  topicIds: [id.topic],
  avoidRepeats: false,
  sections: [
    { title: "A", count: 1, marksEach: "1", types: [], difficulties: [], topicCounts: {} },
  ],
});
const newTest = () => ({
  title: "x",
  instructions: "",
  testDate: "2030-01-01",
  durationMinutes: 30,
  batchId: id.batch,
  templateId: null,
  blueprint: blueprint(),
});
const worksheet = () => ({
  batchId: id.batch,
  title: "x",
  instructions: "",
  topicIds: [id.topic],
  versionIds: [id.version],
});

const marks = (): Call[] => [
  ["GET", `/api/tests/${id.test}/results`],
  [
    "PUT",
    `/api/tests/${id.test}/results`,
    {
      revisionId: id.revision,
      lock: 1,
      entries: [{ studentCodeId: id.student, testQuestionId: id.slot, value: "0" }],
    },
  ],
  ["POST", `/api/tests/${id.test}/results/verify`, { revisionId: id.revision, lock: 1 }],
  [
    "DELETE",
    `/api/tests/${id.test}/results/verify`,
    { revisionId: id.revision, lock: 1, reason: "x" },
  ],
  ["GET", `/api/tests/${id.test}/results.csv`],
  ["GET", `/api/tests/${id.test}/topic-summary`],
  ["POST", "/api/worksheets", worksheet()],
  ["PATCH", `/api/worksheets/${id.sheet}`, worksheet()],
  ["DELETE", `/api/worksheets/${id.sheet}`],
  ["POST", `/api/worksheets/${id.sheet}/approve`],
  ["POST", `/api/worksheets/${id.sheet}/revisions`],
  ["GET", `/api/worksheets/${id.sheet}/pdf`],
  ["GET", `/api/worksheets/${id.sheet}/answers.pdf`],
];
const papers = (): Call[] => [
  ["GET", `/api/test-revisions/${id.revision}/paper.pdf`],
  ["GET", `/api/test-revisions/${id.revision}/key.pdf`],
  ["GET", `/api/test-revisions/${id.revision}/draft-paper.pdf`],
];
const testWrites = (): Call[] => [
  ["POST", "/api/tests", newTest()],
  ["POST", "/api/blueprints/check", { batchId: id.batch, blueprint: blueprint() }],
  ["POST", `/api/tests/${id.test}/revisions`],
  ["POST", `/api/tests/${id.test}/select-questions`, { lock: 0, mode: "all" }],
  [
    "PATCH",
    `/api/test-revisions/${id.revision}`,
    { op: "move", lock: 0, slotId: id.slot, direction: "down" },
  ],
  ["DELETE", `/api/test-revisions/${id.revision}`, { lock: 0 }],
  ["POST", `/api/test-revisions/${id.revision}/approve`, { lock: 0 }],
];
const bankWrites = (): Call[] => [
  ["POST", "/api/questions", question()],
  ["POST", `/api/questions/${id.question}/revisions`],
  ["PATCH", `/api/question-versions/${id.version}`, question()],
  ["DELETE", `/api/question-versions/${id.version}`],
  ["POST", `/api/question-versions/${id.version}/submit`],
];
const reviews = (): Call[] => [
  ["POST", `/api/question-versions/${id.version}/review`, { decision: "return", note: "x" }],
  ["POST", `/api/questions/${id.question}/archive`],
  ["DELETE", `/api/questions/${id.question}/archive`],
];
const setup = (): Call[] => [
  ["POST", "/api/topics", { subjectId: id.subject, name: "x", parentTopicId: null }],
  ["POST", "/api/student-codes", { batchId: id.batch, code: "X-1" }],
  ["PATCH", `/api/student-codes/${id.code}`, { active: false }],
  ["DELETE", `/api/student-codes/${id.code}`],
  ["PATCH", `/api/batches/${id.batch}`, { teacherId: "x" }],
  ["PATCH", `/api/members/${id.member}`, { role: "staff", active: true }],
];
const ownerOnly = (): Call[] => [
  ...setup(),
  ["POST", "/api/subjects", { grade: 9, name: "x", medium: "x", syllabusLabel: "x" }],
  ["POST", "/api/batches", { label: "x", subjectId: id.subject, teacherId: "x" }],
  [
    "PATCH",
    "/api/settings",
    { name: "x", paperFooter: "", revisionThreshold: 50, retentionDays: 90 },
  ],
  ["GET", "/api/settings/export"],
  ["DELETE", "/api/settings/retention"],
];

async function expectAll(who: keyof typeof as, calls: Call[], status: number) {
  for (const [method, url, body] of calls) {
    const response = await as[who].fetch(url, { method, data: body });
    const text = await response.text();
    expect.soft(`${method} ${url} ${response.status()}`, text).toBe(`${method} ${url} ${status}`);
    // A refusal carries a message and nothing about the record.
    expect.soft(Object.keys(JSON.parse(text))).toEqual(["error"]);
  }
}

test("signed-out visitors get nothing", async () => {
  await expectAll(
    "nobody",
    [
      ...marks(),
      ...papers(),
      ...testWrites(),
      ...bankWrites(),
      ...reviews(),
      ...ownerOnly(),
      ["GET", "/api/questions"],
      ["GET", "/api/tests"],
      ["GET", "/api/worksheets"],
      ["GET", "/api/templates"],
      ["GET", `/api/assets/${id.asset}`],
    ],
    401,
  );
  for (const page of ["/today", "/bank", "/settings", `/results/${id.test}`]) {
    const response = await as.nobody.get(page, { maxRedirects: 0 });
    expect(response.headers().location ?? (await response.text())).toContain("/login");
  }
});

test("another institute cannot read or change a record by its id", async () => {
  await expectAll(
    "other",
    [
      ...marks(),
      ...papers(),
      ...testWrites(),
      ...bankWrites(),
      ...reviews(),
      ...setup(),
      ["GET", `/api/assets/${id.asset}`],
    ],
    404,
  );
  // A filter by someone else's subject is a search with no matches.
  const url = `/api/approved-questions?subjectId=${id.subject}`;
  expect(await data(as.other, url)).toEqual({ items: [], total: 0 });
  for (const page of [
    `/bank/${id.question}`,
    `/tests/${id.test}/preview`,
    `/tests/${id.test}/editor`,
    `/results/${id.test}`,
    `/results/${id.test}/insights`,
    `/revision/${id.sheet}`,
  ]) {
    const text = await (await as.other.get(page)).text();
    expect(text).toContain("We could not find that");
    expect(text).not.toMatch(/MSC-|Maple|Chapter Test/);
  }
});

test("a teacher cannot open another teacher's batch", async () => {
  await expectAll("second", [...marks(), ...papers(), ...testWrites()], 404);
});

test("roles limit what each person can do", async () => {
  await expectAll("reviewer", [...marks(), ...testWrites(), ...bankWrites(), ...ownerOnly()], 403);
  await expectAll("teacher", [...reviews(), ...ownerOnly()], 403);
  expect((await as.reviewer.get(papers()[0]![1])).headers()["content-type"]).toBe(
    "application/pdf",
  );
  for (const page of [`/results/${id.test}`, "/revision", "/settings"]) {
    const text = await (await as.reviewer.get(page)).text();
    expect(text).not.toMatch(/MSC-\d/);
  }
});

test("a write from another site is refused", async () => {
  for (const origin of ["https://evil.example", "null"]) {
    const response = await as.owner.fetch("/api/subjects", {
      method: "POST",
      headers: { Origin: origin },
      data: { grade: 9, name: "Planted", medium: "x", syllabusLabel: "x" },
    });
    expect(response.status(), origin).toBeGreaterThanOrEqual(400);
    expect(response.status(), origin).toBeLessThan(500);
  }
});

test("bad ids, bad bodies and bad files are refused without a crash", async () => {
  const status = async (call: Promise<{ status(): number }>) => (await call).status();
  expect(await status(as.owner.get("/api/tests/not-an-id/results"))).toBe(404);
  expect(await status(as.owner.post("/api/tests", { data: { title: "" } }))).toBe(400);
  const text = {
    name: "x.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg onload=alert(1)>"),
  };
  expect(await status(as.owner.post("/api/assets", { multipart: { file: text } }))).toBe(400);
  expect(await status(as.owner.get("/bank?page=abc&topicId=%27--&q=%27%22%3Cscript%3E"))).toBe(200);
});

test("public registration is off and private files have no public address", async () => {
  const response = await as.nobody.post("/api/auth/sign-up/email", {
    data: { email: "new@maple.example", password: "long-password-1", name: "New" },
  });
  expect(response.ok()).toBe(false);
  expect((await as.nobody.get(`/files/${id.asset}`)).status()).toBe(404);
  const image = await as.teacher.get(`/api/assets/${id.asset}`);
  expect(image.headers()).toMatchObject({
    "content-type": "image/png",
    "x-content-type-options": "nosniff",
  });
  expect(image.headers()["cache-control"]).toContain("private");
});

test("removing a person's access works at once", async () => {
  const set = (active: boolean) =>
    as.owner.patch(`/api/members/${id.member}`, { data: { role: "staff", active } });
  expect((await as.second.get("/api/tests")).status()).toBe(200);
  expect((await set(false)).status()).toBe(200);
  expect((await as.second.get("/api/tests")).status()).toBe(401);
  expect((await set(true)).status()).toBe(200);
});
