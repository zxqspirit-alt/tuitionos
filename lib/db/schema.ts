import {
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { Blueprint, SlotRule } from "../domain/blueprint";
import type { RubricStep } from "../domain/question";
import { newId } from "./ids";

const id = () => uuid("id").primaryKey().$defaultFn(newId);
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at("created_at").notNull().defaultNow();
const marks = (name: string) => numeric(name, { precision: 6, scale: 2 });

export const roleEnum = pgEnum("member_role", ["owner", "reviewer", "staff"]);
export const difficultyEnum = pgEnum("difficulty", ["easy", "medium", "hard"]);
export const questionTypeEnum = pgEnum("question_type", ["mcq", "short", "long"]);
export const versionStateEnum = pgEnum("version_state", ["draft", "review", "approved"]);
export const approvalEnum = pgEnum("approval_state", ["draft", "approved"]);
export const sheetStateEnum = pgEnum("sheet_state", ["draft", "verified"]);
export const itemStatusEnum = pgEnum("item_status", ["graded", "missing", "absent"]);

// Tables owned by Better Auth. Property names must match its core schema.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
});
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: at("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: at("access_token_expires_at"),
    refreshTokenExpiresAt: at("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);
export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: at("expires_at").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
  updatedAt: at("updated_at").notNull().defaultNow(),
});

export const organization = pgTable("organization", {
  id: id(),
  name: text("name").notNull(),
  paperFooter: text("paper_footer").notNull().default(""),
  revisionThreshold: integer("revision_threshold").notNull().default(60),
  retentionDays: integer("retention_days").notNull().default(365),
  createdAt: createdAt(),
});
const orgId = () =>
  uuid("org_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });

export const membership = pgTable(
  "membership",
  {
    id: id(),
    orgId: orgId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: roleEnum("role").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  // One institute per login keeps the session scope unambiguous.
  (t) => [uniqueIndex().on(t.userId), index().on(t.orgId)],
);

export const subject = pgTable(
  "subject",
  {
    id: id(),
    orgId: orgId(),
    grade: integer("grade").notNull(),
    name: text("name").notNull(),
    medium: text("medium").notNull(),
    syllabusLabel: text("syllabus_label").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.orgId, t.grade, t.name, t.medium)],
);
export const topic = pgTable(
  "topic",
  {
    id: id(),
    orgId: orgId(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id),
    parentTopicId: uuid("parent_topic_id"),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [uniqueIndex().on(t.subjectId, t.name)],
);
export const classBatch = pgTable(
  "class_batch",
  {
    id: id(),
    orgId: orgId(),
    label: text("label").notNull(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id),
    teacherId: text("teacher_id")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.orgId, t.label)],
);
export const studentCode = pgTable(
  "student_code",
  {
    id: id(),
    orgId: orgId(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => classBatch.id),
    code: text("code").notNull(),
    active: boolean("active").notNull().default(true),
  },
  (t) => [uniqueIndex().on(t.orgId, t.code), index().on(t.batchId)],
);

export const asset = pgTable("asset", {
  id: id(),
  orgId: orgId(),
  mime: text("mime").notNull(),
  bytes: integer("bytes").notNull(),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  createdAt: createdAt(),
});

export const question = pgTable(
  "question",
  {
    id: id(),
    orgId: orgId(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id),
    archived: boolean("archived").notNull().default(false),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orgId, t.subjectId)],
);
export const questionVersion = pgTable(
  "question_version",
  {
    id: id(),
    orgId: orgId(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topic.id),
    type: questionTypeEnum("type").notNull(),
    difficulty: difficultyEnum("difficulty").notNull(),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    correctOption: integer("correct_option"),
    answer: text("answer").notNull(),
    solution: text("solution").notNull().default(""),
    rubric: jsonb("rubric").$type<RubricStep[]>().notNull(),
    marks: marks("marks").notNull(),
    source: text("source").notNull(),
    sourcePermission: text("source_permission").notNull(),
    diagramId: uuid("diagram_id").references(() => asset.id),
    diagramAlt: text("diagram_alt").notNull().default(""),
    state: versionStateEnum("state").notNull().default("draft"),
    reviewNote: text("review_note").notNull().default(""),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    approvedBy: text("approved_by").references(() => user.id),
    approvedAt: at("approved_at"),
    createdAt: createdAt(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex().on(t.questionId, t.version),
    // At most one version per question can be open for changes.
    uniqueIndex("one_open_question_version")
      .on(t.questionId)
      .where(sql`${t.state} <> 'approved'`),
    index().on(t.orgId, t.state),
  ],
);

export const testTemplate = pgTable(
  "test_template",
  {
    id: id(),
    orgId: orgId(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id),
    title: text("title").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    blueprint: jsonb("blueprint").$type<Blueprint>().notNull(),
    version: integer("version").notNull().default(1),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.orgId, t.subjectId, t.title)],
);

export const test = pgTable(
  "test",
  {
    id: id(),
    orgId: orgId(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => classBatch.id),
    templateId: uuid("template_id").references(() => testTemplate.id, { onDelete: "set null" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orgId, t.batchId)],
);
export const testRevision = pgTable(
  "test_revision",
  {
    id: id(),
    orgId: orgId(),
    testId: uuid("test_id")
      .notNull()
      .references(() => test.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    title: text("title").notNull(),
    instructions: text("instructions").notNull().default(""),
    testDate: date("test_date", { mode: "string" }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    totalMarks: marks("total_marks").notNull(),
    blueprint: jsonb("blueprint").$type<Blueprint>().notNull(),
    seed: text("seed").notNull(),
    state: approvalEnum("state").notNull().default("draft"),
    lock: integer("lock").notNull().default(1),
    approvedBy: text("approved_by").references(() => user.id),
    approvedAt: at("approved_at"),
    createdAt: createdAt(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex().on(t.testId, t.revision),
    uniqueIndex("one_draft_test_revision")
      .on(t.testId)
      .where(sql`${t.state} = 'draft'`),
  ],
);
export const testQuestion = pgTable(
  "test_question",
  {
    id: id(),
    orgId: orgId(),
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => testRevision.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    sectionIndex: integer("section_index").notNull(),
    maxMarks: marks("max_marks").notNull(),
    questionVersionId: uuid("question_version_id").references(() => questionVersion.id),
    /** Kept on the slot so that it moves with the slot when the paper is reordered. */
    rule: jsonb("rule").$type<Pick<SlotRule, "types" | "difficulties" | "topicIds">>().notNull(),
    overrideReason: text("override_reason").notNull().default(""),
  },
  (t) => [
    uniqueIndex().on(t.revisionId, t.position),
    uniqueIndex().on(t.revisionId, t.questionVersionId),
    index().on(t.questionVersionId),
  ],
);

export const resultSheet = pgTable("result_sheet", {
  id: id(),
  orgId: orgId(),
  revisionId: uuid("revision_id")
    .notNull()
    .unique()
    .references(() => testRevision.id),
  state: sheetStateEnum("state").notNull().default("draft"),
  notes: text("notes").notNull().default(""),
  lock: integer("lock").notNull().default(1),
  confirmedBy: text("confirmed_by").references(() => user.id),
  confirmedAt: at("confirmed_at"),
  updatedAt: at("updated_at").notNull().defaultNow(),
});
export const resultItem = pgTable(
  "result_item",
  {
    id: id(),
    orgId: orgId(),
    sheetId: uuid("sheet_id")
      .notNull()
      .references(() => resultSheet.id, { onDelete: "cascade" }),
    studentCodeId: uuid("student_code_id")
      .notNull()
      .references(() => studentCode.id, { onDelete: "cascade" }),
    testQuestionId: uuid("test_question_id")
      .notNull()
      .references(() => testQuestion.id),
    status: itemStatusEnum("status").notNull(),
    earnedMarks: marks("earned_marks"),
  },
  (t) => [
    uniqueIndex().on(t.sheetId, t.studentCodeId, t.testQuestionId),
    index().on(t.studentCodeId),
    check("marks_only_when_graded", sql`(${t.status} = 'graded') = (${t.earnedMarks} is not null)`),
    check("marks_not_negative", sql`${t.earnedMarks} is null or ${t.earnedMarks} >= 0`),
  ],
);

export const worksheet = pgTable(
  "worksheet",
  {
    id: id(),
    orgId: orgId(),
    /** Shared by all revisions of one worksheet. */
    seriesId: uuid("series_id").notNull(),
    revision: integer("revision").notNull().default(1),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => classBatch.id),
    title: text("title").notNull(),
    instructions: text("instructions").notNull().default(""),
    topicIds: jsonb("topic_ids").$type<string[]>().notNull(),
    state: approvalEnum("state").notNull().default("draft"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    approvedBy: text("approved_by").references(() => user.id),
    approvedAt: at("approved_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.seriesId, t.revision), index().on(t.orgId, t.batchId)],
);
export const worksheetQuestion = pgTable(
  "worksheet_question",
  {
    id: id(),
    orgId: orgId(),
    worksheetId: uuid("worksheet_id")
      .notNull()
      .references(() => worksheet.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    questionVersionId: uuid("question_version_id")
      .notNull()
      .references(() => questionVersion.id),
  },
  (t) => [uniqueIndex().on(t.worksheetId, t.position), index().on(t.questionVersionId)],
);

export const auditEvent = pgTable(
  "audit_event",
  {
    // A sequence keeps events in order even when several share a timestamp.
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orgId: orgId(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    detail: jsonb("detail").$type<Record<string, string | number>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orgId, t.id)],
);
export const idempotencyKey = pgTable(
  "idempotency_key",
  {
    id: id(),
    orgId: orgId(),
    userId: text("user_id").notNull(),
    key: text("key").notNull(),
    resultId: uuid("result_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.orgId, t.userId, t.key)],
);
