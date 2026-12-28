"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActionStatus, Field, StateTag } from "@/components/ui/bits";
import { ConfirmButton } from "@/components/ui/confirm";
import { api, useAction } from "@/lib/client/api";
import { fromUnits, formatMarks, toUnits } from "@/lib/domain/marks";
import { ruleBreaks } from "@/lib/domain/selection";
import { t } from "@/lib/i18n/en";
import { formatDate } from "@/lib/i18n/format";
import type { ApprovedQuestion } from "@/lib/services/questions";
import type { PaperSlot, TestRevision } from "@/lib/services/tests";
import { Answer, PaperHead, PaperQuestion } from "./paper";
import { Rich } from "./rich";

type Props = {
  orgName: string;
  batch: { id: string; label: string; subjectId: string };
  revision: TestRevision;
  slots: PaperSlot[];
  topics: { id: string; name: string }[];
  problems: string[];
};

const ruleOf = (s: PaperSlot) => ({
  ...s.rule,
  sectionIndex: s.sectionIndex,
  position: s.position,
  marks: s.maxMarks,
});

export function TestEditor({ orgName, batch, revision, slots, topics, problems }: Props) {
  const router = useRouter();
  const { run, fields, ...status } = useAction();
  const [selected, setSelected] = useState<string | null>(
    slots.find((s) => !s.version)?.id ?? null,
  );
  const [view, setView] = useState<"question" | "key">("question");
  const slot = slots.find((s) => s.id === selected) ?? null;
  const filled = slots.filter((s) => s.version);
  const marks = fromUnits(filled.reduce((n, s) => n + toUnits(s.maxMarks), 0));
  const empty = slots.length - filled.length;
  const lock = revision.lock;
  const change = (body: object, message: string) =>
    run(() =>
      api("PATCH", `/api/test-revisions/${revision.id}`, { lock, ...body }).then(() => message),
    );
  const fill = (mode: "empty" | "all") =>
    run(() =>
      api("POST", `/api/tests/${revision.testId}/select-questions`, { lock, mode }).then(
        () => "Questions chosen",
      ),
    );
  const topicName = (id: string) => topics.find((x) => x.id === id)?.name ?? "Unknown topic";

  return (
    <main className={`page full ${slot ? "with-panel" : ""}`}>
      <div className="head">
        <div>
          <Link href="/tests">Tests</Link>
          <h1>{revision.title}</h1>
          <p>
            {batch.label}, {formatDate(revision.testDate)}, revision {revision.revision}{" "}
            <StateTag state="draft" />
          </p>
        </div>
        <div className="actions">
          <ActionStatus {...status} done={status.done || "Draft saved"} />
          <ConfirmButton
            label="Delete draft"
            className="btn quiet"
            title="Delete this draft?"
            confirmLabel="Delete draft"
            disabled={status.busy}
            onConfirm={() =>
              run(async () => {
                const { testRemains } = await api<{ testRemains: boolean }>(
                  "DELETE",
                  `/api/test-revisions/${revision.id}`,
                  { lock },
                );
                router.push(testRemains ? `/tests/${revision.testId}/preview` : "/tests");
              })
            }
          >
            <p>This cannot be undone. Approved revisions are not affected.</p>
          </ConfirmButton>
          <Link className="btn" href={`/tests/${revision.testId}/preview`}>
            Preview
          </Link>
          <ConfirmButton
            label="Review and approve"
            className="btn primary"
            title="Approve this paper?"
            confirmLabel="Approve paper"
            disabled={status.busy || problems.length > 0}
            onConfirm={() =>
              run(async () => {
                await api("POST", `/api/test-revisions/${revision.id}/approve`, { lock });
                router.push(`/tests/${revision.testId}/preview`);
              })
            }
          >
            <ul>
              <li>
                {slots.length} questions add to exactly {formatMarks(revision.totalMarks)} marks.
              </li>
              <li>Every question is approved and appears once.</li>
              {slots.some((s) => s.overrideReason) && (
                <li>Questions outside the blueprint have a reason recorded.</li>
              )}
            </ul>
            <p>
              Please read each question and its answer first. After approval this revision cannot
              change. You can make a new revision later.
            </p>
          </ConfirmButton>
        </div>
      </div>
      {problems.length > 0 && (
        <div className="notice">
          <strong>Before you can approve</strong>
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="tabs" role="group" aria-label="Paper view">
        <button
          type="button"
          aria-pressed={view === "question"}
          onClick={() => setView("question")}
        >
          Question paper
        </button>
        <button type="button" aria-pressed={view === "key"} onClick={() => setView("key")}>
          Answer key
        </button>
      </div>
      <div className="editor">
        <aside aria-label="Blueprint">
          <h2>Blueprint</h2>
          <div style={{ padding: "10px 0 14px" }}>
            <div className="figure">
              {marks} <span className="muted">of {formatMarks(revision.totalMarks)}</span>
            </div>
            {empty > 0 ? (
              <span className="warn">
                {empty} {empty === 1 ? "question" : "questions"} to choose
              </span>
            ) : (
              <span className="muted">All slots are filled</span>
            )}
          </div>
          {revision.blueprint.sections.map((s, i) => {
            const mine = slots.filter((x) => x.sectionIndex === i);
            const have = mine.filter((x) => x.version);
            return (
              <div className="blueprint-section" key={i}>
                <div className="pair strong">
                  <span>Section {s.title}</span>
                  <span className={have.length < s.count ? "warn" : ""}>
                    {have.length} of {s.count}
                  </span>
                </div>
                <div className="small muted">
                  {revision.blueprint.topicIds.map((id) => (
                    <div className="pair" key={id}>
                      <span>{topicName(id)}</span>
                      <span>
                        {have.filter((x) => x.version!.topicId === id).length}
                        {s.topicCounts[id] ? ` (plan ${s.topicCounts[id]})` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="stack tight blueprint-section">
            <button
              className="btn"
              disabled={status.busy || empty === 0}
              onClick={() => fill("empty")}
            >
              Fill empty slots
            </button>
            <ConfirmButton
              label="Choose all again"
              className="btn quiet"
              title="Replace every question?"
              confirmLabel="Choose all again"
              disabled={status.busy}
              onConfirm={() => fill("all")}
            >
              <p>Your swaps and the order in this draft will be lost.</p>
            </ConfirmButton>
          </div>
          <Details
            revision={revision}
            busy={status.busy}
            fields={fields}
            onSave={(d) => change({ op: "details", ...d }, "Details saved")}
          />
        </aside>

        <article className="paper" aria-label={view === "key" ? "Answer key" : "Question paper"}>
          <PaperHead
            organization={orgName}
            title={revision.title}
            lines={[
              `Date: ${formatDate(revision.testDate)} | Time: ${revision.durationMinutes} minutes | Maximum marks: ${formatMarks(revision.totalMarks)}`,
            ]}
          />
          {view === "question" && revision.instructions && <Rich>{revision.instructions}</Rich>}
          {slots.map((s, i) => {
            const section = revision.blueprint.sections[s.sectionIndex]!;
            return (
              <div key={s.id}>
                {(i === 0 || slots[i - 1]!.sectionIndex !== s.sectionIndex) && (
                  <div className="section-head">
                    <strong>Section {section.title}</strong>
                    <span>
                      {section.count} × {formatMarks(section.marksEach)} ={" "}
                      {fromUnits(section.count * toUnits(section.marksEach))} marks
                    </span>
                  </div>
                )}
                <div
                  className={`slot ${s.version ? "" : "unfilled"} ${s.id === selected ? "selected" : ""}`}
                >
                  <button
                    type="button"
                    aria-label={`Select question ${s.position}`}
                    aria-pressed={s.id === selected}
                    onClick={() => setSelected(s.id === selected ? null : s.id)}
                  />
                  {s.version ? (
                    <PaperQuestion
                      number={`${s.position}.`}
                      marks={s.maxMarks}
                      q={s.version}
                      show={view}
                    >
                      {s.overrideReason && (
                        <div className="small warn">
                          Outside the blueprint ({s.breaks.join(", ")}): {s.overrideReason}
                        </div>
                      )}
                    </PaperQuestion>
                  ) : (
                    <div className="q">
                      <strong>{s.position}.</strong>
                      <div>
                        <strong>No question yet.</strong> Needs{" "}
                        {s.rule.topicIds.map(topicName).join(" or ")}, {s.maxMarks}{" "}
                        {s.maxMarks === "1" ? "mark" : "marks"}. Select to choose one.
                      </div>
                      <span>[{s.maxMarks}]</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </article>

        {slot ? (
          <SlotPanel
            key={`${slot.id}:${slot.questionVersionId}`}
            slot={slot}
            slots={slots}
            subjectId={batch.subjectId}
            busy={status.busy}
            onClose={() => setSelected(null)}
            onMove={(direction) =>
              change({ op: "move", slotId: slot.id, direction }, "Question moved")
            }
            onReplace={(versionId, reason) =>
              change({ op: "replace", slotId: slot.id, versionId, reason }, "Question replaced")
            }
          />
        ) : (
          <aside className="panel slot-panel idle">
            <p className="muted">Select a question to see its answer, move it or replace it.</p>
          </aside>
        )}
      </div>
    </main>
  );
}

function Details({
  revision,
  busy,
  fields,
  onSave,
}: {
  revision: TestRevision;
  busy: boolean;
  fields: Record<string, string>;
  onSave: (d: {
    title: string;
    testDate: string;
    durationMinutes: number;
    instructions: string;
  }) => void;
}) {
  return (
    <details className="blueprint-section">
      <summary>Title, date and instructions</summary>
      <form
        className="stack"
        style={{ paddingTop: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          onSave({
            title: String(d.get("title")),
            testDate: String(d.get("testDate")),
            durationMinutes: Number(d.get("durationMinutes")),
            instructions: String(d.get("instructions")),
          });
        }}
      >
        <Field id="d-title" label="Title" error={fields.title}>
          <input id="d-title" name="title" required maxLength={120} defaultValue={revision.title} />
        </Field>
        <Field id="d-date" label="Date" error={fields.testDate}>
          <input
            id="d-date"
            name="testDate"
            type="date"
            required
            defaultValue={revision.testDate}
          />
        </Field>
        <Field id="d-minutes" label="Minutes" error={fields.durationMinutes}>
          <input
            id="d-minutes"
            name="durationMinutes"
            type="number"
            min={5}
            max={300}
            required
            defaultValue={revision.durationMinutes}
          />
        </Field>
        <Field id="d-instructions" label="Instructions" error={fields.instructions}>
          <textarea
            id="d-instructions"
            name="instructions"
            rows={5}
            defaultValue={revision.instructions}
          />
        </Field>
        <button className="btn" disabled={busy}>
          Save details
        </button>
      </form>
    </details>
  );
}

function SlotPanel({
  slot,
  slots,
  subjectId,
  busy,
  onClose,
  onMove,
  onReplace,
}: {
  slot: PaperSlot;
  slots: PaperSlot[];
  subjectId: string;
  busy: boolean;
  onClose: () => void;
  onMove: (d: "up" | "down") => void;
  onReplace: (versionId: string, reason: string) => void;
}) {
  const [found, setFound] = useState<ApprovedQuestion[] | null>(null);
  const [error, setError] = useState("");
  const [wide, setWide] = useState(false);
  const [reason, setReason] = useState("");
  useEffect(() => {
    let live = true;
    api<{ items: ApprovedQuestion[] }>(
      "GET",
      `/api/approved-questions?${new URLSearchParams({ subjectId, marks: slot.maxMarks })}`,
    ).then(
      (r) => live && setFound(r.items),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [subjectId, slot.maxMarks]);

  const used = new Set(slots.map((s) => s.version?.questionId));
  const breaksOf = (v: ApprovedQuestion) => ruleBreaks(ruleOf(slot), { ...v, versionId: v.id });
  const unused = (found ?? []).filter((v) => !used.has(v.questionId));
  const matching = unused.filter((v) => breaksOf(v).length === 0);
  const others = unused.filter((v) => breaksOf(v).length > 0);
  const same = slots.filter((s) => s.sectionIndex === slot.sectionIndex);
  const list = (items: ApprovedQuestion[], needsReason: boolean) =>
    items.map((v) => (
      <button
        type="button"
        className="candidate"
        key={v.id}
        disabled={busy || (needsReason && !reason.trim())}
        onClick={() => onReplace(v.id, needsReason ? reason : "")}
      >
        <Rich>{v.prompt}</Rich>
        <span className="hint">
          {v.topicName}, {t.difficulty[v.difficulty].toLowerCase()}, {t.type[v.type].toLowerCase()}
        </span>
      </button>
    ));

  return (
    <aside className="panel slot-panel stack" aria-label={`Question ${slot.position}`}>
      <div className="pair">
        <h2>Question {slot.position}</h2>
        <span className="muted">
          {slot.maxMarks} {slot.maxMarks === "1" ? "mark" : "marks"}
        </span>
        <button type="button" className="btn quiet close-panel" onClick={onClose}>
          Close
        </button>
      </div>
      {slot.version && (
        <>
          <div className="actions">
            <span className="tag">{slot.topicName}</span>
            <span className="tag">{t.difficulty[slot.version.difficulty]}</span>
            <span className="tag blue">Approved, version {slot.version.version}</span>
          </div>
          <div className="serif">
            <Answer q={slot.version} />
          </div>
          <div className="fields" style={{ gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button
              type="button"
              className="btn"
              disabled={busy || same[0]!.id === slot.id}
              onClick={() => onMove("up")}
            >
              Move up
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy || same.at(-1)!.id === slot.id}
              onClick={() => onMove("down")}
            >
              Move down
            </button>
          </div>
        </>
      )}
      <div>
        <h3>{slot.version ? "Replace with" : "Choose a question"}</h3>
        {error && <div className="notice">{error}</div>}
        {!found && !error && <p className="muted">Loading questions...</p>}
        {found && matching.length === 0 && (
          <p className="muted">
            No unused approved question matches the blueprint. Add one to the bank, or look outside
            it.
          </p>
        )}
        {list(matching, false)}
        {others.length > 0 && (
          <label className="check">
            <input type="checkbox" checked={wide} onChange={(e) => setWide(e.target.checked)} />
            Show {others.length} outside the blueprint
          </label>
        )}
        {wide && (
          <>
            <Field
              id="reason"
              label="Reason for using one of these"
              hint="It is recorded with the paper."
            >
              <input
                id="reason"
                aria-describedby="reason-hint"
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            {list(others, true)}
          </>
        )}
      </div>
    </aside>
  );
}
