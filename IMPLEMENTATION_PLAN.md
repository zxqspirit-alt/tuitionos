# TuitionOS P0 implementation plan

Source: `docs/04_TuitionOS_Playbook.md`, edition 1.0. The repository started empty. Only P0 is in scope.

## Assumptions

- One local demo with fictional data. No live student identities, no AI, no messages, no payments, no deployment.
- Class 9 Maths, English medium. Students exist only as codes such as `MSC-01`.
- An institute owner may approve their own questions (the one-teacher case). A staff teacher needs an owner or reviewer to approve theirs.
- Teachers approve their own papers, worksheets and marks.
- Marks move in steps of 0.5 and are calculated as whole hundredths, never as floating point.

## Stories, in build order

| #   | Story                                                                                           | Depends on |
| --- | ----------------------------------------------------------------------------------------------- | ---------- |
| 1   | Sign in and out; roles; two separate institutes                                                 | -          |
| 2   | Write, review, revise, archive and search questions                                             | 1          |
| 3   | Blueprint and reusable templates with exact totals and an availability check                    | 2          |
| 4   | Seeded selection from approved questions, with visible unfilled slots                           | 3          |
| 5   | Editor: swap, reorder, override with a reason, approve, clone to revise                         | 4          |
| 6   | Page-accurate preview, question paper PDF, separate answer key PDF                              | 5          |
| 7   | Marks per question; missing, absent and zero kept distinct; verify and reopen                   | 5          |
| 8   | Topic insight from entered marks, with incomplete-data warnings                                 | 7          |
| 9   | Revision worksheet with separate answer sheet                                                   | 2, 8       |
| 10  | Settings: institute, subjects, batches, codes, roles, retention, export, deletion, activity log | 1          |
| 11  | Seed, reset, tests, README, walkthrough                                                         | all        |

## Stack decisions

| Area     | Choice                                                                                                                      | Reason                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| App      | Next.js, React, TypeScript, plain CSS tokens                                                                                | Playbook suggestion                                                                                    |
| Database | PostgreSQL through Drizzle. PGlite (PostgreSQL compiled to WebAssembly) locally; a normal server when `DATABASE_URL` is set | The demo needs no database install and uses the same SQL and migrations. Integration tests run on both |
| Auth     | Better Auth: database sessions, scrypt password hashing, secure cookies, rate limit                                         | Maintained library; public sign-up is off                                                              |
| Maths    | KaTeX on screen, MathJax to vector paths in PDFs                                                                            | Both must accept a formula before a question can be saved                                              |
| PDF      | PDFKit on the server                                                                                                        | No browser needed; the same layout tells the preview where pages break                                 |
| Files    | Private storage adapter with a local folder implementation                                                                  | Diagrams are served only after a session and institute check                                           |

## Domain schema

`lib/db/schema.ts` is the source of truth. Every product table carries `org_id`.

- `organization`, `membership(role: owner | reviewer | staff)`, Better Auth tables
- `subject`, `topic(parent_topic_id)`, `class_batch(teacher_id)`, `student_code`
- `question` > `question_version(version, state: draft | review | approved)`. Approved versions never change.
- `test_template(blueprint, version)`
- `test` > `test_revision(state: draft | approved, blueprint, seed)` > `test_question(position, question_version_id or empty, max_marks, override_reason)`
- `result_sheet(state: draft | verified)` > `result_item(status: graded | missing | absent, earned_marks)`
- `worksheet(revision, state)` > `worksheet_question`
- `asset`, `audit_event`, `idempotency_key`

Changes from section 7: `Result` is split into one sheet per test revision and one item per student and question, so that verification covers the whole class. `DraftJob` and `Report` belong to P1 and are not created.

## Data boundaries

- The institute and role come from the session and the membership row. A client-sent institute id is never read.
- Staff see only batches where they are the teacher. Reviewers see questions and papers but no marks. Owners see everything in their institute.
- A record outside the caller's scope returns 404, so its existence is not revealed.
- Audit events hold ids and counts, not question text or marks.

## Routes

Screens: `/login /today /bank /bank/new /bank/:id /tests /tests/new /tests/:id/editor /tests/:id/preview /results /results/:testId /results/:testId/insights /revision /revision/new /revision/:id /settings`

API: the P0 routes in playbook section 7, plus blueprint check, slot changes, clone, templates, assets, settings and export. CSV import, AI drafts and student reports are P1.

## Risks

| Risk                                  | Control                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------- |
| Wrong mark totals                     | Integer arithmetic in pure functions; checked again inside the approval transaction |
| Approved content changes later        | Papers pin question version ids; approved rows are guarded and tested               |
| Two people edit at once               | Row locks plus a version number; a stale save gets 409                              |
| Missing marks read as zero            | Separate status; excluded from totals; blocks verification                          |
| Answers leak into the question paper  | Separate renderers; a test proves the paper file does not depend on the answers     |
| Data crosses institutes               | Two-institute tests at service and HTTP level                                       |
| Maths content errors in the demo bank | Every answer worked through again after writing; still needs an experienced teacher |
| Embedded database opened twice        | Lock file with process id and a clear message                                       |

## Test cases

- Unit: blueprint totals, contradictory counts, matching, duplicates, impossible selection, score bounds, half marks, missing and absent, topic sums, rich text parsing.
- Integration: version pinning, approval guards, concurrent edits, role and tenant access, repeated requests, no answers in the paper.
- End to end: add question, review, 40-mark paper, PDFs, partial marks, incomplete warning, verify, worksheet; plus HTTP access checks, accessibility scan and three screen widths.
