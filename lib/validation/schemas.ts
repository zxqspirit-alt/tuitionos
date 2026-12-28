import { z } from "zod";
import { DIFFICULTIES, QUESTION_TYPES } from "../domain/blueprint";
import { isHalfStep, toUnits } from "../domain/marks";

const line = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
const block = (max: number) => z.string().trim().max(max, "This text is too long.");
export const uuid = z.uuid();
const uuids = z.array(uuid).max(200);

export const markValue = z
  .string()
  .trim()
  .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter marks as a number.")
  .refine((v) => /^\d{1,3}(\.\d{1,2})?$/.test(v) && isHalfStep(toUnits(v)), "Use steps of 0.5.");
const positiveMark = markValue.refine((v) => Number(v) > 0, "Marks must be more than 0.");

export const questionInput = z.object({
  subjectId: uuid,
  topicId: z.uuid("Choose a topic."),
  type: z.enum(QUESTION_TYPES),
  difficulty: z.enum(DIFFICULTIES),
  prompt: line(4000, "Question text"),
  options: z.array(block(500)).max(6),
  correctOption: z.number().int().min(0).max(5).nullable(),
  answer: block(2000),
  solution: block(6000),
  rubric: z.array(z.object({ step: block(500), marks: positiveMark })).max(20),
  marks: positiveMark,
  source: line(200, "Source"),
  sourcePermission: line(200, "Permission"),
  diagramId: uuid.nullable(),
  diagramAlt: block(300),
});
export type QuestionInput = z.infer<typeof questionInput>;

export const reviewInput = z
  .object({ decision: z.enum(["approve", "return"]), note: block(1000).default("") })
  .refine((v) => v.decision === "approve" || v.note.length > 0, {
    path: ["note"],
    message: "Say what needs to change.",
  });

const section = z.object({
  title: line(20, "Section name"),
  count: z.number().int().min(1, "At least 1 question.").max(60, "At most 60 questions."),
  marksEach: positiveMark,
  types: z.array(z.enum(QUESTION_TYPES)),
  difficulties: z.array(z.enum(DIFFICULTIES)),
  topicCounts: z.record(z.string(), z.number().int().min(0).max(60)),
});
export const blueprintInput = z.object({
  targetMarks: positiveMark,
  topicIds: uuids,
  avoidRepeats: z.boolean(),
  sections: z.array(section).max(8),
});

const testDetails = {
  title: line(120, "Title"),
  instructions: block(1500),
  testDate: z.iso.date("Choose a date."),
  durationMinutes: z.number().int().min(5, "At least 5 minutes.").max(300, "At most 300 minutes."),
};
export const testInput = z.object({
  ...testDetails,
  batchId: z.uuid("Choose a class batch."),
  templateId: uuid.nullable(),
  blueprint: blueprintInput,
});
export type TestInput = z.infer<typeof testInput>;
export const blueprintCheckInput = z.object({ batchId: uuid, blueprint: blueprintInput });

const lock = z.number().int().min(0);
export const lockInput = z.object({ lock });
export const revisionChange = z.discriminatedUnion("op", [
  z.object({ op: z.literal("details"), lock, ...testDetails }),
  z.object({
    op: z.literal("replace"),
    lock,
    slotId: uuid,
    versionId: uuid,
    reason: block(300).default(""),
  }),
  z.object({ op: z.literal("move"), lock, slotId: uuid, direction: z.enum(["up", "down"]) }),
]);
export type RevisionChange = z.infer<typeof revisionChange>;
export const selectInput = z.object({ lock, mode: z.enum(["empty", "all"]) });

export const templateInput = z.object({
  subjectId: uuid,
  title: line(120, "Template name"),
  durationMinutes: testDetails.durationMinutes,
  blueprint: blueprintInput,
});

export const resultsInput = z.object({
  revisionId: uuid,
  lock,
  notes: block(2000).optional(),
  entries: z
    .array(z.object({ studentCodeId: uuid, testQuestionId: uuid, value: z.string().max(12) }))
    .max(20000),
});
export const verifyInput = z.object({ revisionId: uuid, lock });
export const reopenInput = z.object({
  revisionId: uuid,
  lock,
  reason: line(300, "Reason"),
});

export const worksheetInput = z.object({
  batchId: z.uuid("Choose a class batch."),
  title: line(120, "Title"),
  instructions: block(1500),
  topicIds: uuids.min(1, "Choose at least one topic."),
  versionIds: uuids.min(1, "Add at least one question.").max(60, "Use at most 60 questions."),
});
export type WorksheetInput = z.infer<typeof worksheetInput>;

export const orgInput = z.object({
  name: line(80, "Institute name"),
  paperFooter: block(120),
  revisionThreshold: z.number().int().min(1, "Use 1 to 100.").max(100, "Use 1 to 100."),
  retentionDays: z.number().int().min(30, "At least 30 days.").max(3650, "At most 3650 days."),
});
export const subjectInput = z.object({
  grade: z.number().int().min(1).max(12, "Use a class from 1 to 12."),
  name: line(60, "Subject"),
  medium: line(30, "Medium"),
  syllabusLabel: line(80, "Syllabus label"),
});
export const topicInput = z.object({
  subjectId: uuid,
  name: line(80, "Topic"),
  parentTopicId: uuid.nullable(),
});
export const batchInput = z.object({
  label: line(60, "Batch name"),
  subjectId: uuid,
  teacherId: line(100, "Teacher"),
});
export const batchPatch = z.object({ teacherId: line(100, "Teacher") });
export const codeInput = z.object({
  batchId: uuid,
  // A digit is required so that a person's name is not accepted as a code.
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(?=.*\d)[A-Z0-9-]{2,12}$/, "Use 2 to 12 letters, digits or dashes, with a digit."),
});
export const codePatch = z.object({ active: z.boolean() });
export const memberPatch = z.object({
  role: z.enum(["owner", "reviewer", "staff"]),
  active: z.boolean(),
});

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional());
const pageNumber = optional(z.coerce.number().int().min(1).max(100000));
/** Search filters from the address bar. A bad value is ignored rather than shown as an error. */
export const bankQuery = z.object({
  q: optional(z.string().trim().max(200)).catch(undefined),
  subjectId: optional(uuid).catch(undefined),
  topicId: optional(uuid).catch(undefined),
  difficulty: optional(z.enum(DIFFICULTIES)).catch(undefined),
  type: optional(z.enum(QUESTION_TYPES)).catch(undefined),
  state: optional(z.enum(["draft", "review", "approved", "archived"])).catch(undefined),
  page: pageNumber.catch(undefined),
});
export const pickQuery = z.object({
  subjectId: uuid,
  topicIds: z.preprocess((v) => (v ? String(v).split(",") : []), uuids),
  difficulty: optional(z.enum(DIFFICULTIES)),
  type: optional(z.enum(QUESTION_TYPES)),
  marks: optional(markValue),
  q: optional(z.string().trim().max(200)),
});
export const listQuery = z.object({
  state: optional(z.enum(["draft", "approved"])).catch(undefined),
  batchId: optional(uuid).catch(undefined),
  page: pageNumber.catch(undefined),
  revisionId: optional(uuid).catch(undefined),
});
