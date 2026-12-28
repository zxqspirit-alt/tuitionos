"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionStatus, describe, Field } from "@/components/ui/bits";
import { ApiError, api, newKey, useAction } from "@/lib/client/api";
import { DIFFICULTIES, QUESTION_TYPES } from "@/lib/domain/blueprint";
import { t } from "@/lib/i18n/en";
import type { Catalogue } from "@/lib/services/shared";
import type { QuestionInput } from "@/lib/validation/schemas";
import { PaperQuestion } from "./paper";

type Created = { id: string; versionId: string };
const LETTERS = "ABCDEF";
const MATHS = "Write maths between $ signs, for example $\\frac{1}{2}$, $\\sqrt{3}$ or $x^2$.";

export function QuestionForm({
  subjects,
  topics,
  versionId,
  initial,
}: Pick<Catalogue, "subjects" | "topics"> & { versionId?: string; initial?: QuestionInput }) {
  const router = useRouter();
  const { run, fields, ...status } = useAction();
  const [key] = useState(newKey);
  const [created, setCreated] = useState<Created | null>(null);
  const [q, setQ] = useState<QuestionInput>(() => ({
    subjectId: initial?.subjectId ?? subjects[0]?.id ?? "",
    topicId: initial?.topicId ?? "",
    type: initial?.type ?? "mcq",
    difficulty: initial?.difficulty ?? "medium",
    marks: initial?.marks ?? "1",
    prompt: initial?.prompt ?? "",
    options: initial?.options.length ? initial.options : ["", "", "", ""],
    correctOption: initial?.correctOption ?? null,
    answer: initial?.answer ?? "",
    solution: initial?.solution ?? "",
    rubric: initial?.rubric ?? [],
    source: initial?.source ?? "",
    sourcePermission: initial?.sourcePermission ?? "",
    diagramId: initial?.diagramId ?? null,
    diagramAlt: initial?.diagramAlt ?? "",
  }));
  const set = <K extends keyof QuestionInput>(name: K, value: QuestionInput[K]) =>
    setQ((old) => ({ ...old, [name]: value }));
  const text = (
    name: "marks" | "prompt" | "answer" | "solution" | "source" | "sourcePermission" | "diagramAlt",
    hint = false,
  ) => ({
    ...describe(name, fields[name], hint),
    value: q[name],
    onChange: (e: { target: { value: string } }) => set(name, e.target.value),
  });
  const rubricError =
    fields.rubric ?? Object.entries(fields).find(([name]) => name.startsWith("rubric."))?.[1];

  const save = (submit: boolean) =>
    run(async () => {
      let id = versionId ?? created?.versionId;
      let questionId = created?.id;
      if (id) await api("PATCH", `/api/question-versions/${id}`, q);
      else {
        const saved = await api<Created>("POST", "/api/questions", q, key);
        // Kept so that a failed submit does not add the question a second time.
        setCreated(saved);
        id = saved.versionId;
        questionId = saved.id;
      }
      if (submit) await api("POST", `/api/question-versions/${id}/submit`);
      if (questionId) router.push(`/bank/${questionId}`);
      return submit ? "Sent for review" : "Draft saved";
    });

  async function upload(file: File | undefined) {
    if (!file) return;
    await run(async () => {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/assets", { method: "POST", body });
      const result = await response.json();
      if (!response.ok)
        throw new ApiError(result.error.message, { diagramId: result.error.message });
      set("diagramId", result.data.id);
      return "Diagram added. Save the draft to keep it.";
    });
  }

  return (
    <div className="split">
      <form
        className="stack"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
      >
        <div className="fields">
          {subjects.length > 1 && (
            <Field id="subjectId" label="Subject" error={fields.subjectId}>
              <select
                {...describe("subjectId", fields.subjectId)}
                value={q.subjectId}
                disabled={!!versionId}
                onChange={(e) => setQ({ ...q, subjectId: e.target.value, topicId: "" })}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    Class {s.grade} {s.name}, {s.medium}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field id="topicId" label="Topic" error={fields.topicId}>
            <select
              {...describe("topicId", fields.topicId)}
              value={q.topicId}
              onChange={(e) => set("topicId", e.target.value)}
            >
              <option value="">Choose a topic</option>
              {topics
                .filter((x) => x.subjectId === q.subjectId)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field id="type" label="Type">
            <select
              id="type"
              value={q.type}
              onChange={(e) => set("type", e.target.value as QuestionInput["type"])}
            >
              {QUESTION_TYPES.map((x) => (
                <option key={x} value={x}>
                  {t.type[x]}
                </option>
              ))}
            </select>
          </Field>
          <Field id="difficulty" label="Difficulty">
            <select
              id="difficulty"
              value={q.difficulty}
              onChange={(e) => set("difficulty", e.target.value as QuestionInput["difficulty"])}
            >
              {DIFFICULTIES.map((x) => (
                <option key={x} value={x}>
                  {t.difficulty[x]}
                </option>
              ))}
            </select>
          </Field>
          <Field id="marks" label="Marks" error={fields.marks}>
            <input {...text("marks")} inputMode="decimal" />
          </Field>
        </div>
        <Field id="prompt" label="Question" hint={MATHS} error={fields.prompt}>
          <textarea {...text("prompt", true)} rows={4} />
        </Field>
        <Field
          id="diagram"
          label="Diagram (optional)"
          hint="PNG or JPEG, up to 1 MB. Use only your own or authorised images."
          error={fields.diagramId}
        >
          <input
            {...describe("diagram", undefined, true)}
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </Field>
        {q.diagramId && (
          <>
            <Field id="diagramAlt" label="Describe the diagram in words" error={fields.diagramAlt}>
              <input {...text("diagramAlt")} />
            </Field>
            <div>
              <button
                type="button"
                className="btn"
                onClick={() => setQ({ ...q, diagramId: null, diagramAlt: "" })}
              >
                Remove diagram
              </button>
            </div>
          </>
        )}
        {q.type === "mcq" ? (
          <fieldset className="stack tight">
            <legend>Options. Select the correct one.</legend>
            {q.options.map((option, i) => (
              <div className="line-item" key={i}>
                <input
                  type="radio"
                  name="correct"
                  aria-label={`Option ${LETTERS[i]} is correct`}
                  checked={q.correctOption === i}
                  onChange={() => set("correctOption", i)}
                />
                <input
                  aria-label={`Option ${LETTERS[i]}`}
                  value={option}
                  onChange={(e) =>
                    set(
                      "options",
                      q.options.map((o, k) => (k === i ? e.target.value : o)),
                    )
                  }
                />
                <button
                  type="button"
                  className="btn quiet"
                  aria-label={`Remove option ${LETTERS[i]}`}
                  disabled={q.options.length <= 2}
                  onClick={() =>
                    setQ({
                      ...q,
                      options: q.options.filter((_, k) => k !== i),
                      correctOption:
                        q.correctOption === null || q.correctOption === i
                          ? null
                          : q.correctOption - (q.correctOption > i ? 1 : 0),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            {(fields.options || fields.correctOption) && (
              <span className="error">{fields.options ?? fields.correctOption}</span>
            )}
            {q.options.length < 6 && (
              <div>
                <button
                  type="button"
                  className="btn quiet"
                  onClick={() => set("options", [...q.options, ""])}
                >
                  Add option
                </button>
              </div>
            )}
          </fieldset>
        ) : (
          <Field id="answer" label="Approved answer" error={fields.answer}>
            <textarea {...text("answer")} rows={2} />
          </Field>
        )}
        <Field id="solution" label="Explanation (optional)" error={fields.solution}>
          <textarea {...text("solution")} rows={3} />
        </Field>
        <fieldset className="stack tight">
          <legend>Marking steps</legend>
          <span className="hint">
            Steps must add to {q.marks || "the question"} marks. Long answers need them.
          </span>
          {q.rubric.map((r, i) => {
            const change = (part: Partial<typeof r>) =>
              set(
                "rubric",
                q.rubric.map((x, k) => (k === i ? { ...x, ...part } : x)),
              );
            return (
              <div className="line-item step" key={i}>
                <input
                  aria-label={`Step ${i + 1}`}
                  value={r.step}
                  onChange={(e) => change({ step: e.target.value })}
                />
                <input
                  aria-label={`Marks for step ${i + 1}`}
                  inputMode="decimal"
                  value={r.marks}
                  onChange={(e) => change({ marks: e.target.value })}
                />
                <button
                  type="button"
                  className="btn quiet"
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() =>
                    set(
                      "rubric",
                      q.rubric.filter((_, k) => k !== i),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            );
          })}
          {rubricError && <span className="error">{rubricError}</span>}
          <div>
            <button
              type="button"
              className="btn quiet"
              onClick={() => set("rubric", [...q.rubric, { step: "", marks: "1" }])}
            >
              Add step
            </button>
          </div>
        </fieldset>
        <div className="fields">
          <Field
            id="source"
            label="Source"
            hint="Who wrote it, or where it came from."
            error={fields.source}
          >
            <input {...text("source", true)} />
          </Field>
          <Field
            id="sourcePermission"
            label="Permission to use"
            hint="For example: my own work."
            error={fields.sourcePermission}
          >
            <input {...text("sourcePermission", true)} />
          </Field>
        </div>
        <div className="actions">
          <button className="btn" disabled={status.busy}>
            Save draft
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={status.busy}
            onClick={() => save(true)}
          >
            Save and send for review
          </button>
          <ActionStatus {...status} />
        </div>
      </form>
      <section className="stack tight" aria-label="Preview">
        <h2>Preview</h2>
        <div className="paper">
          <PaperQuestion number="1." marks={q.marks} q={q} show="both" />
        </div>
      </section>
    </div>
  );
}
