"use client";
import { type ReactNode, useRef } from "react";
import { ActionStatus, describe, Field } from "@/components/ui/bits";
import { ConfirmButton } from "@/components/ui/confirm";
import { api, useAction } from "@/lib/client/api";
import { t } from "@/lib/i18n/en";
import type { Settings } from "@/lib/services/settings";

/** A small form that sends its named fields, clears itself after adding, and shows field errors. */
function QuickForm({
  build,
  url,
  method = "POST",
  submit,
  done,
  children,
}: {
  build: (d: FormData) => unknown;
  url: string;
  method?: "POST" | "PATCH";
  submit: string;
  done: string;
  children: (fields: Record<string, string>) => ReactNode;
}) {
  const { run, fields, ...status } = useAction();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="stack"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const body = build(new FormData(e.currentTarget));
        const ok = await run(() => api(method, url, body).then(() => done));
        if (ok && method === "POST") form.current?.reset();
      }}
    >
      {children(fields)}
      <div className="actions">
        <button className="btn" disabled={status.busy}>
          {submit}
        </button>
        <ActionStatus {...status} />
      </div>
    </form>
  );
}
const s = (d: FormData, name: string) => String(d.get(name) ?? "");

export function InstitutePanel({ org }: { org: Settings["org"] }) {
  return (
    <div style={{ maxWidth: 640 }}>
      <QuickForm
        url="/api/settings"
        method="PATCH"
        submit="Save settings"
        done="Settings saved"
        build={(d) => ({
          name: s(d, "name"),
          paperFooter: s(d, "paperFooter"),
          revisionThreshold: Number(s(d, "revisionThreshold")),
          retentionDays: Number(s(d, "retentionDays")),
        })}
      >
        {(f) => (
          <>
            <Field
              id="name"
              label="Institute name"
              hint="Printed at the top of every paper."
              error={f.name}
            >
              <input {...describe("name", f.name, true)} name="name" defaultValue={org.name} />
            </Field>
            <Field
              id="paperFooter"
              label="Paper footer"
              hint="Printed at the bottom of every page."
              error={f.paperFooter}
            >
              <input
                {...describe("paperFooter", f.paperFooter, true)}
                name="paperFooter"
                defaultValue={org.paperFooter}
              />
            </Field>
            <Field
              id="revisionThreshold"
              label="Suggest revision below (%)"
              hint="A topic with a lower share of marks is suggested for practice. You always decide."
              error={f.revisionThreshold}
            >
              <input
                {...describe("revisionThreshold", f.revisionThreshold, true)}
                name="revisionThreshold"
                type="number"
                defaultValue={org.revisionThreshold}
              />
            </Field>
            <Field
              id="retentionDays"
              label="Keep marks for (days)"
              hint="Older marks are listed under Data and privacy, where you can delete them."
              error={f.retentionDays}
            >
              <input
                {...describe("retentionDays", f.retentionDays, true)}
                name="retentionDays"
                type="number"
                defaultValue={org.retentionDays}
              />
            </Field>
            <p className="small muted">
              The interface is in English. Gujarati and Hindi need a reviewed translation first.
            </p>
          </>
        )}
      </QuickForm>
    </div>
  );
}

export function SubjectsPanel({ subjects, topics, templates }: Settings) {
  const { run, ...status } = useAction();
  return (
    <div className="columns">
      <section className="stack">
        {subjects.map((x) => {
          const mine = topics.filter((y) => y.subjectId === x.id);
          return (
            <div key={x.id}>
              <h2>
                Class {x.grade} {x.name}
              </h2>
              <p className="muted">
                {x.medium} medium. {x.syllabusLabel}
              </p>
              <ul>
                {mine.map((y) => (
                  <li key={y.id}>
                    {y.parentTopicId ? `${mine.find((p) => p.id === y.parentTopicId)?.name}: ` : ""}
                    {y.name}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <h2>Test templates</h2>
        <ActionStatus {...status} />
        {templates.length === 0 && (
          <p className="muted">Save a template from the Create test page.</p>
        )}
        <div>
          {templates.map((x) => (
            <div className="row pair" key={x.id} style={{ alignItems: "center" }}>
              <span>
                <strong>{x.title}</strong>, version {x.version}
              </span>
              <ConfirmButton
                label="Delete"
                className="btn quiet"
                title={`Delete ${x.title}?`}
                confirmLabel="Delete template"
                onConfirm={() =>
                  run(() => api("DELETE", `/api/templates/${x.id}`).then(() => "Template deleted"))
                }
              >
                <p>Tests made from it are not affected.</p>
              </ConfirmButton>
            </div>
          ))}
        </div>
      </section>
      <section className="stack">
        <div className="panel stack">
          <h2>Add topic</h2>
          <QuickForm
            url="/api/topics"
            submit="Add topic"
            done="Topic added"
            build={(d) => {
              const parent = topics.find((x) => x.id === s(d, "parentTopicId"));
              const subjectId = s(d, "subjectId");
              return {
                subjectId,
                name: s(d, "topic"),
                parentTopicId: parent?.subjectId === subjectId ? parent.id : null,
              };
            }}
          >
            {(f) => (
              <>
                <Field id="t-subject" label="Subject" error={f.subjectId}>
                  <select id="t-subject" name="subjectId">
                    {subjects.map((x) => (
                      <option key={x.id} value={x.id}>
                        Class {x.grade} {x.name}, {x.medium}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="t-name" label="Topic name" error={f.name}>
                  <input {...describe("t-name", f.name)} name="topic" />
                </Field>
                <Field id="t-parent" label="Part of (optional)">
                  <select id="t-parent" name="parentTopicId">
                    <option value="">No parent topic</option>
                    {topics
                      .filter((x) => !x.parentTopicId)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </Field>
              </>
            )}
          </QuickForm>
        </div>
        <div className="panel stack">
          <h2>Add subject</h2>
          <QuickForm
            url="/api/subjects"
            submit="Add subject"
            done="Subject added"
            build={(d) => ({
              grade: Number(s(d, "grade")),
              name: s(d, "subject"),
              medium: s(d, "medium"),
              syllabusLabel: s(d, "syllabusLabel"),
            })}
          >
            {(f) => (
              <>
                <div className="fields">
                  <Field id="s-grade" label="Class" error={f.grade}>
                    <input
                      {...describe("s-grade", f.grade)}
                      name="grade"
                      type="number"
                      defaultValue={9}
                    />
                  </Field>
                  <Field id="s-name" label="Subject" error={f.name}>
                    <input {...describe("s-name", f.name)} name="subject" />
                  </Field>
                  <Field id="s-medium" label="Medium" error={f.medium}>
                    <input
                      {...describe("s-medium", f.medium)}
                      name="medium"
                      defaultValue="English"
                    />
                  </Field>
                </div>
                <Field
                  id="s-label"
                  label="Syllabus label"
                  hint="Your own words, for example the textbook edition."
                  error={f.syllabusLabel}
                >
                  <input {...describe("s-label", f.syllabusLabel, true)} name="syllabusLabel" />
                </Field>
              </>
            )}
          </QuickForm>
        </div>
      </section>
    </div>
  );
}

export function BatchesPanel({ batches, codes, members, subjects }: Settings) {
  const { run, ...status } = useAction();
  const teachers = members.filter((m) => m.active && m.role !== "reviewer");
  return (
    <div className="stack">
      <div className="notice info">
        Use codes, never names. Keep the list that links codes to students outside TuitionOS.
      </div>
      <ActionStatus {...status} />
      <div className="columns">
        <section className="stack">
          {batches.map((b) => (
            <div key={b.id} className="stack tight">
              <h2>{b.label}</h2>
              <Field id={`teacher-${b.id}`} label="Teacher">
                <select
                  id={`teacher-${b.id}`}
                  value={b.teacherId}
                  disabled={status.busy}
                  onChange={(e) =>
                    run(() =>
                      api("PATCH", `/api/batches/${b.id}`, { teacherId: e.target.value }).then(
                        () => "Teacher changed",
                      ),
                    )
                  }
                >
                  {members
                    .filter((m) => m.userId === b.teacherId || teachers.includes(m))
                    .map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name}
                      </option>
                    ))}
                </select>
              </Field>
              <div>
                {codes
                  .filter((c) => c.batchId === b.id)
                  .map((c) => (
                    <div
                      className="row pair"
                      key={c.id}
                      style={{ alignItems: "center", padding: "4px 0" }}
                    >
                      <span>
                        <strong>{c.code}</strong>{" "}
                        {!c.active && <span className="tag">Inactive</span>}
                      </span>
                      <span className="actions">
                        <button
                          type="button"
                          className="btn quiet"
                          disabled={status.busy}
                          aria-label={`${c.active ? "Deactivate" : "Activate"} ${c.code}`}
                          onClick={() =>
                            run(() =>
                              api("PATCH", `/api/student-codes/${c.id}`, {
                                active: !c.active,
                              }).then(() => `${c.code} updated`),
                            )
                          }
                        >
                          {c.active ? "Deactivate" : "Activate"}
                        </button>
                        <ConfirmButton
                          label="Delete"
                          className="btn quiet"
                          title={`Delete ${c.code} and all its marks?`}
                          confirmLabel="Delete code and marks"
                          onConfirm={() =>
                            run(() =>
                              api("DELETE", `/api/student-codes/${c.id}`).then(
                                () => `${c.code} deleted`,
                              ),
                            )
                          }
                        >
                          <p>This cannot be undone. Export your data first if you need a copy.</p>
                        </ConfirmButton>
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </section>
        <section className="stack">
          {batches.length > 0 && (
            <div className="panel stack">
              <h2>Add student code</h2>
              <QuickForm
                url="/api/student-codes"
                submit="Add code"
                done="Code added"
                build={(d) => ({ batchId: s(d, "batchId"), code: s(d, "code") })}
              >
                {(f) => (
                  <>
                    <Field id="c-batch" label="Class batch">
                      <select id="c-batch" name="batchId">
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field
                      id="c-code"
                      label="Code"
                      hint="Letters, digits and dashes, for example MSC-09."
                      error={f.code}
                    >
                      <input {...describe("c-code", f.code, true)} name="code" />
                    </Field>
                  </>
                )}
              </QuickForm>
            </div>
          )}
          <div className="panel stack">
            <h2>Add batch</h2>
            <QuickForm
              url="/api/batches"
              submit="Add batch"
              done="Batch added"
              build={(d) => ({
                label: s(d, "label"),
                subjectId: s(d, "subjectId"),
                teacherId: s(d, "teacherId"),
              })}
            >
              {(f) => (
                <>
                  <Field id="b-label" label="Batch name" error={f.label}>
                    <input {...describe("b-label", f.label)} name="label" />
                  </Field>
                  <Field id="b-subject" label="Subject">
                    <select id="b-subject" name="subjectId">
                      {subjects.map((x) => (
                        <option key={x.id} value={x.id}>
                          Class {x.grade} {x.name}, {x.medium}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="b-teacher" label="Teacher" error={f.teacherId}>
                    <select id="b-teacher" name="teacherId">
                      {teachers.map((m) => (
                        <option key={m.userId} value={m.userId}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </>
              )}
            </QuickForm>
          </div>
        </section>
      </div>
    </div>
  );
}

export function TeamPanel({ members }: { members: Settings["members"] }) {
  const { run, ...status } = useAction();
  const save = (m: Settings["members"][number], part: Partial<{ role: string; active: boolean }>) =>
    run(() =>
      api("PATCH", `/api/members/${m.id}`, { role: m.role, active: m.active, ...part }).then(
        () => `${m.name} updated`,
      ),
    );
  return (
    <div className="stack">
      <ActionStatus {...status} />
      <div>
        {members.map((m) => (
          <div className="row fields" key={m.id} style={{ alignItems: "end" }}>
            <div>
              <strong>{m.name}</strong>
              <div className="muted">{m.email}</div>
            </div>
            <Field id={`role-${m.id}`} label="Role">
              <select
                id={`role-${m.id}`}
                value={m.role}
                disabled={status.busy}
                onChange={(e) => save(m, { role: e.target.value })}
              >
                {Object.entries(t.role).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={m.active}
                disabled={status.busy}
                onChange={(e) => save(m, { active: e.target.checked })}
              />
              Can sign in and work
            </label>
          </div>
        ))}
      </div>
      <p className="small muted">
        Teachers see only their own batches. Reviewers approve questions and see papers, but never
        marks. Adding new people is not available in this demo.
      </p>
    </div>
  );
}

export function DataPanel({ days, expired }: { days: number; expired: number }) {
  const { run, ...status } = useAction();
  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <section className="stack tight">
        <h2>Export</h2>
        <p>
          Download everything your institute has stored: questions, papers, codes, marks, worksheets
          and activity.
        </p>
        <div>
          <a className="btn" href="/api/settings/export">
            Export all data (JSON)
          </a>
        </div>
      </section>
      <section className="stack tight">
        <h2>Old marks</h2>
        <p>
          {expired === 0
            ? `No marks are older than ${days} days.`
            : `Marks for ${expired} ${expired === 1 ? "test are" : "tests are"} older than ${days} days.`}{" "}
          Nothing is deleted automatically.
        </p>
        <div className="actions">
          <ConfirmButton
            label="Delete old marks"
            title={`Delete marks older than ${days} days?`}
            confirmLabel="Delete old marks"
            disabled={status.busy || expired === 0}
            onConfirm={() =>
              run(async () => {
                const { deleted } = await api<{ deleted: number }>(
                  "DELETE",
                  "/api/settings/retention",
                );
                return `Marks deleted for ${deleted} ${deleted === 1 ? "test" : "tests"}`;
              })
            }
          >
            <p>This cannot be undone. The papers stay.</p>
          </ConfirmButton>
          <ActionStatus {...status} />
        </div>
      </section>
      <section className="stack tight">
        <h2>One student code</h2>
        <p>To delete one code and all its marks, open Batches and codes.</p>
      </section>
      <div className="notice">
        This is a local demo for fictional data. Do not enter real student information before an
        authorised adult has arranged a privacy review.
      </div>
    </div>
  );
}
