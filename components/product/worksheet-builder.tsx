"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActionStatus, describe, Field } from "@/components/ui/bits";
import { api, newKey, useAction } from "@/lib/client/api";
import { DIFFICULTIES } from "@/lib/domain/blueprint";
import { fromUnits, toUnits } from "@/lib/domain/marks";
import { t } from "@/lib/i18n/en";
import type { ApprovedQuestion } from "@/lib/services/questions";
import type { Catalogue } from "@/lib/services/shared";
import type { WorksheetInput } from "@/lib/validation/schemas";
import { Rich } from "./rich";

export function WorksheetBuilder({
  id,
  batches,
  topics,
  initial,
}: Pick<Catalogue, "batches" | "topics"> & { id?: string; initial: WorksheetInput }) {
  const router = useRouter();
  const { run, fields, ...status } = useAction();
  const [key] = useState(newKey);
  const [form, setForm] = useState(initial);
  const [difficulty, setDifficulty] = useState("");
  const [bank, setBank] = useState<{ subjectId: string; items: ApprovedQuestion[] } | null>(null);
  const [error, setError] = useState("");
  const subjectId = batches.find((b) => b.id === form.batchId)!.subjectId;

  useEffect(() => {
    let live = true;
    api<{ items: ApprovedQuestion[] }>(
      "GET",
      `/api/approved-questions?${new URLSearchParams({ subjectId })}`,
    ).then(
      (r) => live && setBank({ subjectId, items: r.items }),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [subjectId]);

  const items = bank?.subjectId === subjectId ? bank.items : null;
  const inTopics = (items ?? []).filter((q) => form.topicIds.includes(q.topicId));
  const chosen = inTopics.filter((q) => form.versionIds.includes(q.id));
  const shown = inTopics.filter((q) => !difficulty || q.difficulty === difficulty);
  // A newer approved version or an archived question can no longer be saved from this list.
  const outdated = items ? form.versionIds.filter((v) => !items.some((q) => q.id === v)).length : 0;
  const total = fromUnits(chosen.reduce((n, q) => n + toUnits(q.marks), 0));

  const save = () =>
    run(async () => {
      const body = {
        ...form,
        versionIds: form.versionIds.filter((v) => chosen.some((q) => q.id === v)),
      };
      if (id) await api("PATCH", `/api/worksheets/${id}`, body);
      const target = id ?? (await api<{ id: string }>("POST", "/api/worksheets", body, key)).id;
      router.push(`/revision/${target}`);
      return "Draft saved";
    });

  return (
    <form
      className="split left"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="stack">
        <Field id="title" label="Title" error={fields.title}>
          <input
            {...describe("title", fields.title)}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <Field id="batchId" label="Class batch">
          <select
            id="batchId"
            value={form.batchId}
            disabled={!!id}
            onChange={(e) => {
              const next = batches.find((b) => b.id === e.target.value)!;
              setForm({
                ...form,
                batchId: next.id,
                ...(next.subjectId === subjectId ? {} : { topicIds: [], versionIds: [] }),
              });
            }}
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="instructions" label="Instructions" error={fields.instructions}>
          <textarea
            {...describe("instructions", fields.instructions)}
            rows={2}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          />
        </Field>
        <fieldset>
          <legend>Topics</legend>
          {topics
            .filter((x) => x.subjectId === subjectId)
            .map((x) => (
              <label className="check" key={x.id}>
                <input
                  type="checkbox"
                  checked={form.topicIds.includes(x.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      topicIds: e.target.checked
                        ? [...form.topicIds, x.id]
                        : form.topicIds.filter((v) => v !== x.id),
                    })
                  }
                />
                {x.name}
              </label>
            ))}
        </fieldset>
        <Field id="difficulty" label="Show difficulty">
          <select
            id="difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="">Any</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {t.difficulty[d]}
              </option>
            ))}
          </select>
        </Field>
        <div className="blueprint-section stack tight">
          <div className="figure">
            {total} {total === "1" ? "mark" : "marks"}
          </div>
          <p className="muted" role="status">
            {chosen.length} {chosen.length === 1 ? "question" : "questions"} chosen
          </p>
          {outdated > 0 && (
            <div className="notice">
              {outdated} earlier {outdated === 1 ? "question has" : "questions have"} changed or
              been archived and will be left out. Choose the current version instead.
            </div>
          )}
          <button className="btn primary wide" disabled={status.busy || chosen.length === 0}>
            Save draft
          </button>
          <ActionStatus {...status} />
        </div>
      </div>
      <section>
        <h2 style={{ marginBottom: 12 }}>Approved questions</h2>
        {error && <div className="notice">{error}</div>}
        {!items && !error && <p className="muted">Loading questions...</p>}
        {items && form.topicIds.length === 0 && (
          <p className="muted">Choose a topic to see its questions.</p>
        )}
        {items && form.topicIds.length > 0 && shown.length === 0 && (
          <p className="muted">No approved questions here yet. Try another topic or difficulty.</p>
        )}
        {shown.map((q) => (
          <label className="pick" key={q.id}>
            <input
              type="checkbox"
              checked={form.versionIds.includes(q.id)}
              onChange={(e) =>
                setForm({
                  ...form,
                  versionIds: e.target.checked
                    ? [...form.versionIds, q.id]
                    : form.versionIds.filter((v) => v !== q.id),
                })
              }
            />
            <span className="serif">
              <Rich>{q.prompt}</Rich>
              <span className="hint" style={{ display: "block", fontFamily: "var(--sans)" }}>
                {q.topicName}, {t.difficulty[q.difficulty].toLowerCase()},{" "}
                {t.type[q.type].toLowerCase()}
                {q.diagramId ? ", with diagram" : ""}
              </span>
            </span>
            <span className="serif">[{q.marks}]</span>
          </label>
        ))}
      </section>
    </form>
  );
}
