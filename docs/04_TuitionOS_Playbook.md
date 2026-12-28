# TuitionOS — Product, business & engineering playbook

**Edition:** 1.0 | **Market:** Ahmedabad school-subject tuition classes and coaching institutes | **Status:** proposed concept, not validated or built

**One sentence:** Help teachers create syllabus-aligned assessments, review results and prepare targeted revision work while retaining control over every question and mark.

## 1. What are we selling?

Sell saved teacher preparation time and consistent assessment workflows, not automated decisions about children. Start with small Class 8–10 tuition institutes that run regular chapter tests, in one subject/medium (e.g., Class 9 Maths); add subjects and Gujarati medium after content quality validation. The paying customer is tutor/owner. Teachers are day-to-day users; students/parents initially receive teacher-prepared documents outside platform. No student accounts, public ranking or tracking in V1.

| Repetitive work | Product solution | Benefit to demonstrate |
|---|---|---|
| Selecting chapter questions and balancing sections | Blueprint builder + approved topic-tagged question bank | Minutes preparing paper; blueprint match |
| Typing/formatting questions and marks | Teacher-controlled paper editor with numbering, math and print preview | Formatting corrections/time |
| Writing answer keys and marking schemes | Reuse approved keys; AI draft solution/rubric checked by teacher | Draft-to-approved time; accuracy |
| Producing alternate practice sets | Question bank selection using difficulty, topic and exclusion constraints | Time creating variant |
| Reusing test structures | Template for weekly/mega test, marks & duration settings | Time setting up next paper |
| Calculating marks manually | Manual or validated CSV mark entry; deterministic total/check | Entry corrections/time |
| Identifying weak topics from marks | Teacher-reviewed topic summary using question tags & entered marks | Time finding revision topics |
| Writing revision worksheets | Recommend approved practice questions by topic; teacher approves | Worksheet prep time |
| Updating parents repeatedly | Private report generated from reviewed marks and teacher notes, no auto-send | Time preparing report |
| Checking handwritten papers | P2 assisted transcription/mark suggestions with teacher review; no automatic final grades | Teacher audit accuracy and time if validated |

V1 does not access school accounts, scrape copyrighted textbook or test databases, provide leaked exam content, impersonate students, rank students publicly, use biometric attendance, surveil children, generate student diagnoses, make high-stakes decisions, send unsolicited reports, or automate final grading. Optionally use licensed or teacher-authored materials with permission; respect edition/syllabus and source. Output review remains teacher responsibility. Live child data stays off prototype until adult-led authorization and professional privacy review.

## 2. Value and defensibility

**Sales pitch:** “Your teachers already know what students should learn. TuitionOS gives them back preparation time by connecting their question bank, exam blueprint, marking scheme, marks and revision worksheets. Every paper and parent report remains under their control.”

| Alternative | What is missing | Our difference |
|---|---|---|
| Chatbot | May produce unreviewed or wrong questions, inconsistent formatting | Approved question bank, constraint checking, source and review |
| Word/Excel | Requires repetitive formatting and manual analysis | Repeatable exam blueprint, paper/mark pipeline, topic analytics |
| Generic class management SaaS | Attendance/fees may be main purpose | Focused academic workflow, not competing on generic ERP |
| Copycat AI generator | Can make similar draft questions | Teacher-authored library, reviewed tags, math rendering, trusted versioning, dependable assessments |

Defensibility comes from institution-controlled approved assets and repeated workflow, not collecting more child data. Build robust math formatting, structured rubrics, tested blueprint constraints, teacher feedback loops, and reliable import/export. Use reviewed content from consenting creators or original synthetic examples only. Support local languages after qualified educator review. Do not lock schools into platform or share records across institutions.

### Fictional workflow

Teacher needs a 40-mark chapter test. Select Class 9, subject Maths, teacher-authored topic set; enter blueprint: 10 × 1 mark, 5 × 2, 4 × 5 = 40 marks. Choose topic and difficulty distribution; bank fills slots with approved questions and warns if not enough. Teacher swaps one question, checks answer key and exports a branded PDF. After paper, enters question-level marks under synthetic student codes, sees which topic needs revision, then creates targeted worksheet from approved bank. Nothing is sent automatically. Teacher approves every published paper and mark.

## 3. Proposed pricing and business model

Testable INR proposals; no claim of market validation. Taxes, AI usage, support and printed materials outside prices unless included in written agreement; adult handles contracts, payment and real data arrangements.

| Plan | Monthly | Setup | Scope |
|---|---:|---:|---|
| Teacher | ₹799 | ₹999 | 1 teacher, 50 pseudonymous student records after live approval, unlimited fair-use paper exports, 30 AI draft requests |
| Small Tuition | ₹1,499 | ₹1,999 | 3 staff, 150 records, templates, result summaries and 100 drafts |
| Professional | ₹2,999 | ₹3,999 | 10 staff, 500 records, team question review, reports and 250 drafts |
| Institute | ₹4,999+ | Custom | Larger capacity, authorized content migration, admin roles and custom onboarding |

Start with a 14-day pilot of teacher-authored questions and dummy marks, no payment automation. Agree on a task: produce two approved papers and one revision worksheet; measure preparation time, correction count and teacher satisfaction. Paid subscription only after owner agrees useful value. Avoid rewarding students for using service or advertising to children.

Illustration: 8 tests/month × 30 minutes saved = 4 hours. At ₹300/hour of teacher capacity, ₹1,200/month; Teacher plan ₹799 before other costs. Larger class may benefit from report and revision time. Actual savings vary because saved time may not result in lower spending. Track AI/model cost per draft, support hours, content preparation costs; do not offer unlimited costly generation without usage controls.

## 4. How to get clients in Ahmedabad

Initial customers: small tuition centers where one owner/teacher makes weekly tests. Start with your existing understanding of tuition routines and trusted adult introduction to tutors. Do not approach or market directly to other students, collect answer sheets or contacts without authorization, or upload private records into coding/model services.

1. Interview 10 tutor owners/teachers, starting with one subject/medium. Ask for a walkthrough of question paper preparation using teacher-created or redacted sample content.
2. Target teachers who prepare multiple assessments/month, reuse formats, and are willing to check questions and rubrics.
3. Offer a 15-minute demo with synthetic Maths question bank and marks. Show blueprint → preview → answer key → revision practice.
4. Select 2 pilot tutors, with adult-managed consent; use only original/authorized questions, mock student codes and synthetic marks initially. Review with educator before accepting any real data.
5. Compare baseline time from previous workflow; show time to approved paper, errors caught, and worksheet preparation. If paper quality is poor, pause AI drafts and improve bank/constraints.
6. Convert validated users; offer teacher-to-teacher introduction with permission, or small educational workshop using demo. Never share student performance or use private classroom results as advertising.

**Discovery questions:** How many tests/month? How long does selecting, typing and checking take? Do you reuse an exam pattern? Which subject has hardest formatting? How are marks entered and checked? What problems have you seen with AI questions? Who may approve reports? How much would verified time savings be worth?

**Outreach:** “Hello, I'm exploring software for tuition teachers who make chapter tests every week. Would you like to see a sample that creates a printable paper from an approved question bank, prepares an answer key and helps plan revision? I can demonstrate it with original example questions and dummy marks.”

**Objections:** “ChatGPT can make papers” → demonstrate reviewed questions, correct mark totals, reused blueprints, solution keys and print quality. “AI may be wrong” → teacher review mandatory; deterministic selection from approved bank first. “Privacy” → no student identity in prototype; role restrictions and adult-approved deployment. “I have no time to import” → seed a teacher-provided small topic set with permission, build only after useful feedback.

## 5. Product interface design

**Identity:** calm editorial study desk, warm white #FAFAF6, ink #202C35, deep blue #365F9D, amber #A9671E for warnings, thin grey borders and simple document previews. Keep information dense without clutter. Main navigation: Today / Question Bank / Tests / Results / Revision / Settings. Main action “Create test”. Focus desktop for paper editor and printing; mobile for reviewing work and progress. Support reviewed localized interface. Use readable equations; no complex animation or gamified rankings.

| Screen / route | Key UI / main action | Required states |
|---|---|---|
| /today | Upcoming tests, incomplete reviews, recent documents, Create test | Empty prompt with demo blueprint |
| /bank | Search/filter class, subject, topic, difficulty, status; Add question, import authorized | Approved vs draft; source and ownership visible |
| /bank/:id | Rich question text, math preview, options, answer, points, topic tags, rubric, author/source, review | Draft/review/approved/archived; no hidden auto-approve |
| /tests/new | Batch, title, date, marks, duration, language, section blueprint, permitted topics | Validate exact total and available question constraints |
| /tests/:id/editor | Sidebar blueprint, editable paper preview, question slots, replace/select, answer key toggle | Warn missing slots/incorrect marks/duplicates; approve then PDF |
| /tests/:id/preview | Print preview A4, header, page numbers, approved marks/sections, separate answers | No answer key in question paper; check page breaks |
| /results/:testId | Roster aliases, per-question marks table, absent/not graded, CSV preview, totals | Zero distinct from missing/absent; max bound |
| /results/:testId/insights | Topic breakdown, count and points, incomplete-data indicator, teacher notes | No causal diagnosis, no public ranking |
| /revision/new | Select class/topic, difficulty, points, reviewed bank questions, answer sheet | Teacher selection and PDF review required |
| /reports/:studentCode | Private reviewed result and next-practice note, PDF export | Teacher-only; no auto messaging; no sensitive label |
| /settings | Organization, class/subject, reviewed language, branding, roles, retention/export | Privacy settings and role checks |

### Example paper builder
    
    TuitionOS     Tests / Class 9 Maths Test                  [Preview]
    ┌────────────────────┬───────────────────────────────────────┐
    │ Blueprint          │ Test title                             │
    │ Section A: 10 × 1  │ 1. [Approved question]          [1]    │
    │ Section B: 5 × 2   │ 2. [Approved question]          [1]    │
    │ Section C: 4 × 5   │ ...                                   │
    │ Total 40/40        │ [Replace question]                    │
    │ Topic filters      │ [Answer key / Rubric tab]              │
    └────────────────────┴───────────────────────────────────────┘
    Draft saved                              [Review and approve]

Math equations should remain legible in print via vetted math renderer. PDF uses readable A4 font, proper margins, diagrams supplied or original, correct numbering, no content overflow. Student report uses descriptive learning practice not body, personality or ability labels. Accessible text, keyboard controls, loading and missing data states.

## 6. Feature development plan for Claude Code

**P0:** authentication & org roles; teacher-authored/authorized question bank and review; template/blueprint editor; deterministic constrained selection; paper and separate key PDF; fictional batches/roster codes; mark entry + basic topic analytics; revision worksheet; demo and tests. No integrations and no live student identities or AI needed.

**P1:** AI draft question/solution with required teacher verification; reviewed Gujarati/Hindi content and templates; validated marks CSV; private teacher-reviewed report; historical practice tracking with authorized minimal data.

**P2:** assisted handwriting transcription/mark suggestions only after privacy and educator quality assessment, explicit permission, human checks and ability to correct; no auto-grading or high-stakes student decisions. Add advanced features only if teachers validated P0. Never use live answers in training or other third-party models without separate explicit authorization.

### Detailed acceptance logic

- Question schema: subject, grade, syllabus label provided by teacher, chapter/topic IDs, difficulty (teacher-labelled), type (MCQ/short/long), question text, optional options, marks, approved key, rubric steps/points, source permission, version, status. Rubric points sum to marks. Each MCQ has clear approved correct option; check no accidental duplicate options.
- Blueprint: title, duration, date, sections, number of questions, marks per question, topic distribution, permitted difficulty, no repeat if configured. Compute total exactly, guard contradictory counts. Treat teacher's topic and difficulty as preferences/constraints explicitly. Use deterministic seeded selection from approved matching question versions, guarantee no duplicates, show unsatisfied slots rather than invent or pull unauthorized questions. Teacher may manually override with logged reason; still must match total before approval.
- Paper revision: pin exact question versions, order, marks, title, source refs and key. Draft mutable until approval. Approved versions immutable. Clone to revise, export print PDF and separate answer key with same revision and correct numbering.
- Result: students represented by codes (synthetic initially). Per-question score between 0 and question mark; absent/missing separate from zero. A test score is complete only if all questions are graded or marked intentionally absent. Sum using exact decimal if half marks supported. Do not invent data or turn missing into zero. Teacher verifies final grades.
- Topic analysis: each question has primary topic; show sum earned / possible for graded eligible entries only and sample count; absent excluded; multi-topic handling either primary-only or fractions that sum to one, not double count. Display incomplete if insufficient marks; no definitive claims about capability. Recommend revision topics for teacher review using configured threshold; never diagnose students.
- Revision worksheet: choose approved questions linked to selected topics, allow differentiated practice difficulty chosen by teacher. No automatically assigning punitive tasks or labels. Print with answer sheet separate. No generation from protected textbook passages unless supplied/authorized.
- AI draft: use authorized teacher-provided topic/rules and approved source; output JSON question, points, solution, rubric, difficulty suggestion, cited source IDs (if relevant). Never claim exact official paper alignment; mark “AI draft, check required”; teacher checks correctness, language, copyright, difficulty, fairness. Validate JSON and marks; do not publish automatically.
- Reports: aggregate accurate entered results, teacher notes, suggested revision topics phrased as practice. Individual PDF restricted to teacher/authorized adult, no public link V1. Data export/deletion access owner only. No final grading automation.

## 7. Data and routes

| Entity | Important fields |
|---|---|
| ClassBatch | orgId, label, grade, subjectId, medium, teacherId |
| Subject / Topic | orgId, grade, syllabusLabel, name, parentTopicId |
| Question / QuestionVersion | orgId, subject/topicIds, type, promptMarkdown, math, options, correctAnswer, marksDecimal, rubric, difficulty, sourcePermission, version, state, approvedBy |
| TestTemplate | orgId, subjectId, title, blueprintJson, version |
| Test / TestRevision | batchId, templateId, title, totalMarks, duration, date, revision, state, approvedAt |
| TestQuestion | revisionId, questionVersionId, order, section, maxMarks |
| StudentCode | orgId, batchId, code, active; no identity needed for demo |
| Result / ResultItem | testRevisionId, studentCodeId, questionId, earnedMarks, status, confirmedBy, updatedAt |
| Worksheet | batchId, topicIds, selectedQuestionVersionIds, title, state, revision |
| DraftJob | orgId, sourceRefs, payload, locale, schemaVersion, state, reviewer |
| Report / AuditLog | studentCodeId, author, snapshot, approvalStatus; actor/action/time scoped by org |

Routes: POST/GET /api/questions; POST /api/questions/:id/revisions; POST /api/question-versions/:id/review; POST /api/tests; POST /api/tests/:id/select-questions; PATCH /api/test-revisions/:id; POST /api/test-revisions/:id/approve; GET /api/test-revisions/:id/paper.pdf; GET /api/test-revisions/:id/key.pdf; PUT /api/tests/:id/results; POST /api/results/import/preview; POST /api/results/import/commit; GET /api/tests/:id/topic-summary; POST /api/worksheets; GET /api/worksheets/:id/pdf; POST /api/drafts/questions; GET /api/reports/:studentCode. Validate tenant, staff role and approval state on server.

**AI system prompt:** “Draft an original practice question for the provided teacher-approved topic, difficulty and marks. Use only authorized supplied reference context. Return JSON: prompt, options if MCQ, correct answer, explanation, rubric with points summing to total marks, suggested topic, difficulty and source refs. Do not reproduce protected test/textbook content, claim official exam prediction, use student personal data or make ability/health judgments. Draft must be reviewed by teacher.” Math correctness and educational appropriateness require teacher verification.

## 8. Demo fixture & acceptance

Fictional tuition name 'Maple Study Centre'; Class 9 Maths, three topics, at least 30 original simple practice questions with teacher-reviewed flag in demo only, 8 fictional student codes, one 40-mark blueprint, one test with fictional results including absent/missing values and one worksheet. Never use real student's name, marks, handwriting or family contact.

- Unit tests: blueprint arithmetic, incompatible constraints, duplicate prevention, impossible selection, question version snapshot, score bounds, half marks, absent/missing handling, topic math.
- E2E: teacher adds question → reviewer approves → creates valid 40-mark test → paper/key PDF → enters partial results → sees incomplete indicator → verifies marks → revision worksheet.
- Access: staff role cannot see unassigned batch unless role permits; public route cannot retrieve marks; cross-org denied; users can export authorized data; no live child data in logs or model prompts.
- AI: invalid rubric/JSON/timeout → retain draft editor; no automatic approval. Teacher correction saved only to approved question version.
- PDF QA: long math expressions, wrapping, diagrams, multi-page, distinct answer key, totals consistent. Review as teacher on mobile and desktop.
- Pilot gate: experienced teacher checks content accuracy, question rights, mark totals and privacy process. Launch only after explicit adult-led readiness.

## 9. Shared technical blueprint — instructions to the coding agent

This section is included intentionally in this standalone playbook. You can upload this file alone to Claude Code; none of the other playbooks is needed. Treat all pricing, product names, demo values and workflow assumptions as provisional product-design decisions, not verified market facts or legal requirements. This document is a specification, not working software. Do not build the other four products in this repository.

### A. Start and boundaries

Read the entire playbook first. Inspect the repository and its instructions; if empty, initialize one standalone web application for THIS product. If existing code is present, preserve the working conventions and identify conflicts before changing anything. Write IMPLEMENTATION_PLAN.md with P0 stories, dependencies, data boundaries, routes, risk register and test cases from this document. Then implement the end-to-end vertical slice, test it, and only extend to P1 on explicit approval. Do not make real accounts, send messages, charge money, import real people or connect production systems by default. Do not claim the product is finished if it is a UI shell.

The requester needs simple instructions and a functional local demo. Provide a short README with quickstart, demo logins (seed-only), environment setup, a screen map, known limitations and steps to verify critical journeys.

### B. Recommended implementation stack (adapt to the repository)

- TypeScript end to end; Next.js/React for responsive web pages, server handlers and typed UI; Tailwind CSS or plain CSS with product tokens. Use a UI library only if already chosen, and restyle to original design. Avoid copying proprietary interfaces.
- PostgreSQL with Prisma or a comparable typed database layer. Migrations and seed script committed. Local docker compose or SQLite option only if consistent with the design and transaction tests; document differences. Tenant scoping must be tested on actual chosen production database.
- Zod or equivalent server validation. Use stable UUIDs for identifiers, UTC timestamps stored and localized at display, explicit units, exact decimals or integer paise for money, never floating point currency.
- Auth via a well-maintained framework/library with server sessions, password hashing, session expiry, secure cookies and logout. Local synthetic demo account access; don't implement insecure DIY token/password systems. Role checks server-side.
- Private object storage with local demo adapter. PDF generator or print-to-PDF with reproducible server export, page-break and content validation. Public assets only exposed after explicit approval.
- Background jobs for external AI tasks, reports and file generation where necessary; keep P0 synchronous if safe and adequate. Queue with bounded retries, job status, idempotency, budget limits and visible fallback. No model needed for P0 core task.
- Use a provider-neutral AI adapter for P1 chosen by the user after consent and cost review. Do not assume provider capabilities, current pricing or API names. Mock adapter should work without credentials; typed schema, validation, prompt version and source IDs. External calls disabled by default.
- Use environment config for database/host/storage, feature flags and authorized integrations; never place secrets in source or browser. Supply .env.example with names and safe local values only.

### C. Repository layout (suggested)

    app/
      (auth)/                login, session and role-aware navigation
      (workspace)/           private product-specific screens
      public/                purpose-built approved public routes, if applicable
      api/                   typed server endpoints
    components/
      ui/                    reusable form, table, dialog, toast and status
      product/               domain-specific components
    lib/
      auth/                  session, permissions, tenant guards
      db/                    migrations, models and transaction helpers
      domain/                business rules (pure typed functions)
      validation/            schemas and error types
      ai/                    mock interface, adapter, approved prompts
      storage/               private storage, access helpers
      pdf/                   document templates and rendering
      audit/                 privacy-safe event recording
    tests/
      unit/                  domain math, status rules, edge cases
      integration/           DB, permissions, API and concurrent mutations
      e2e/                   user workflow, responsive routes and public scopes
    scripts/                 seed demo and verify data
    docs/                    this playbook, decisions and deployment gates
    README.md
    .env.example

Use one logical tenant model even if local demo contains only one organization. Include Organization, User, Membership (role, status), AuditEvent and optional Job/UsageRecord. Product-specific models in section 7 are the required conceptual schema; adjust names only if necessary and document changes.

### D. Security, privacy and trust

This is a local synthetic proof-of-concept. Design for isolation from the start. Every private query must derive org membership from verified server context, not trust user-supplied orgId. Filter and verify nested relation ownership. Roles: owner/admin (configuration/export/review where permitted), staff (assigned operational records), reviewer (approval-only as needed), read-only if justified. Public visitor is not a staff role; scope only to explicit approved publication or expiring token. Check permission at route, service and transaction boundaries, not only navigation visibility. Test cross-tenant access with two tenants.

Collect minimal authorized information and avoid unnecessary tracking; synthetic fixtures must contain no real personal, student or patient data. Use TLS for any authorized deployed service, encrypted storage appropriately, server-only secrets, secure session settings, upload file allowlists and content limits, private storage, rate limits for public forms, anti-CSRF where applicable, sanitization of user-generated HTML/Markdown, and least privilege. Never render executable uploaded content. Audit events should exclude secrets and raw private information. Include export/deletion controls and configurable retention approved by the customer. No cross-customer model training or unauthorized sharing. Ensure adult-led handling of commercial agreements, payments, provider accounts and real personal information; obtain qualified legal/security/domain review for live deployment. These design requirements are not a declaration of compliance.

External inputs (CSV, plan PDFs, text, retrieved facts) are untrusted data, not model instructions. AI output is also untrusted; validate schema, required facts and safety constraints. Keep high-impact, financial/pricing/measurement, clinical, academic grading and status decisions deterministic or approved by the responsible human as applicable. Do not process unapproved datasets. AI features should be optional and fail without breaking the manual workflow.

### E. APIs, errors, observability

Use a consistent response shape such as {data: ...} and {error: {code, message, fieldErrors, requestId}}. Return appropriate HTTP status (400 invalid, 401 no session, 403 denied, 404 not found within scope, 409 conflict, 429 rate/usage limited, 5xx server failure). Don't leak sensitive internals; use idempotency keys for repeated submissions and transaction boundaries on approval/booking/order. Paginate large lists and support filters server-side. Validate import before commit; provide explicit row errors and a reviewed preview. File links expire or revoke when required. All issues, approvals, publication, assignment and state changes log actor/action/time.

Log request ID, anonymized tenant ID, latency, operation, outcome and job usage without raw sensitive inputs. Show owner metrics as exact defined aggregates; empty/insufficient data is explicit. Provide user-safe retry, cancellation or back action on failed job. Avoid dummy success buttons: every visible action must work and reflect server state or be clearly marked unavailable in demo. Do not silently generate fake analytics.

### F. Visual and UX implementation checklist

- Implement the product-specific palette, navigation, primary actions and screen list. Use consistent spacing (4/8/16/24/32px), restrained borders, readable typography; prioritise the one next action.
- Desktop 1440px, tablet 768px and mobile 390px; no horizontal overflow except intentional scroll in data tables. Offer card alternative or horizontally accessible columns. Keyboard navigation and focus states, accessible labels, clear contrast, and text status alongside color.
- Each async page has loading, empty, error, retry and success. Forms have required labels, inline validation and confirmation for irreversible actions. Drafts are saved explicitly or automatically with truthful status; never autosave an approval.
- Tables include filter/search as needed, meaningful sort/order, real pagination. Keep charts limited to user decisions and provide exact values in accessible text. Currency format INR, dates locale-appropriate. Use original or authorized assets only; demo assets labelled and never represented as real customer properties/work/results.
- Every printable artifact contains title, relevant version, date, necessary qualifications, page breaks and correct totals when applicable. Check exports visually at final size.
- Localize interface strings via dictionaries; English default. Do not claim Gujarati/Hindi support until translations and domain-specific phrasing are reviewed by a knowledgeable person.

### G. Implementation phases and deliverables

| Phase | Deliverable | Gate |
|---|---|---|
| 0 — Scope | Confirm P0 workflows, assumptions, mock assets, data model, roles, plan | Agree uncertainty; no live integrations |
| 1 — Foundations | Repo startup, database migrations, seed fixtures, auth and tenant isolation, nav design | New local install works, role tests pass |
| 2 — Vertical slice | Complete main domain workflow from input → controlled output → approval/action using synthetic data | Domain unit tests, end-to-end test, output persists across refresh |
| 3 — Usability | Other P0 screens, search/filter, exports, mobile, validation/empty/error, audits | Visual and functional QA, no dead controls |
| 4 — Pilot demo | Seed reset command, README/demo guide, baseline and comparison metrics, test report, issue list | Demonstrate to authorized business owner with fictional data only |
| 5 — Optional P1 | Approved model/integration adapters, language/content review, usage limits | Only explicit approval and cost/security review |
| 6 — Commercial launch | Domain/security/privacy review, approved contracts and data handling, monitoring/backups/support | Responsible adults and qualified professionals approve; otherwise stay in demo |

At completion report exact implemented features, requirements not implemented and why, setup commands verified, test results, screenshots or screen routes, and known limitations. Run formatter, linter, typecheck, unit tests, integration tests, end-to-end happy path, authorization tests, accessibility/visual checks and production build. Do not represent skipped tests as passing. Include separate demo and deployment instructions. Deployment must not be automatic.

**Definition of done:** fresh installation runs locally; seed can reset deterministically; login and tenant isolation work; primary workflow completes with persisted records and correct calculations; all P0 screens necessary for the primary workflow are interactive; test cases pass or failures are documented; docs contain data/usage limits; no unapproved external activity; no misleading real customer or professional claims; user can demonstrate the product independently with synthetic data.

## 10. Validation and go/no-go decisions

Before coding optional features, validate the painful workflow and its frequency. Collect baseline task times with consent in a simulated workflow; choose one metric and compare a small number of equivalent tasks in the prototype, noting sample size, variation and any changes in process. Ask the buyer what they would pay and why; verbal enthusiasm is not evidence of demand. Price-test proposals with adult-managed commercial processes, and verify actual usage costs before commitments. Keep an issue register: problem, evidence, severity, workaround, owner and next validation. Decide to continue only if customer confirms problem frequency, prototype saves real effort without new significant errors, cost/support burden is manageable, and domain/privacy review is satisfied. Do not launch or scale if the main workflow cannot be trusted.

**Not independently verified:** local business counts, competitor coverage, buyer budgets, cost savings, proposed prices, current platform/API capabilities, and professional/legal requirements for deployment. Validate those with appropriate research, direct interviews and qualified reviewers. No guarantees of revenue, client acquisition, or commercial defensibility.

## 11. Copy this instruction into Claude Code with this file

```text
Read this playbook from start to finish. Build ONLY the P0 product described
here as a standalone, original, minimalistic responsive web app. Use existing
repository conventions if present; otherwise choose the suggested stack.

First write an implementation plan and a domain schema. Then implement and test
the complete primary workflow using fictional seed data. Use deterministic
business logic for calculations, filtering, status transitions and approvals.
Make each specified primary screen functional, persist records, validate input,
handle errors and enforce server-side role/tenant permissions.

Do not activate external services, send real messages, charge payments, gather
real private/customer/student/patient data, deploy publicly, or claim legal or
professional compliance. Use mocked AI/storage/messaging where needed and leave
P1/P2 off by default. Do not invent approved data or add unnecessary features.

Create README.md, .env.example, migrations, seed, tests and a demo walkthrough.
Run the relevant tests, type checks and build. Fix failures before delivery
or explicitly report them. At the end, summarize completed items, exact commands
to launch demo, demo credentials if applicable, known limitations and proposed
next work. Ask me before starting P1 or connecting real services.
```
