"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ActionStatus, describe, Field } from "@/components/ui/bits";
import { api, newKey, useAction } from "@/lib/client/api";
import {
  type Blueprint,
  type BlueprintSection,
  blueprintProblems,
  blueprintUnits,
  DIFFICULTIES,
  QUESTION_TYPES,
  sectionUnits,
} from "@/lib/domain/blueprint";
import { formatMarks, fromUnits, toUnits } from "@/lib/domain/marks";
import { t } from "@/lib/i18n/en";
import { today } from "@/lib/i18n/format";
import type { Catalogue } from "@/lib/services/shared";

type Template = {
  id: string;
  subjectId: string;
  title: string;
  durationMinutes: number;
  blueprint: Blueprint;
};
type Initial = {
  batchId: string;
  title: string;
  durationMinutes: number;
  instructions: string;
  blueprint: Blueprint;
};
type Check = {
  problems: string[];
  sections: { title: string; needed: number; available: number }[];
};

const INSTRUCTIONS = "1. All questions are compulsory.\n2. Show your working where needed.";
const newSection = (title: string): BlueprintSection => ({
  title,
  count: 5,
  marksEach: "1",
  types: [],
  difficulties: [],
  topicCounts: {},
});
const whole = (text: string) => Math.max(0, Math.trunc(Number(text) || 0));
const validMark = (m: string) => /^\d{1,3}(\.\d{1,2})?$/.test(m.trim());
const markOf = (m: string) => (validMark(m) ? m.trim() : "0");

export function TestBuilder({
  topics,
  batches,
  templates,
  initial,
}: Pick<Catalogue, "topics" | "batches"> & { templates: Template[]; initial: Initial | null }) {
  const router = useRouter();
  const { run, fields, ...status } = useAction();
  const [key] = useState(newKey);
  const [batchId, setBatchId] = useState(initial?.batchId ?? batches[0]!.id);
  const subjectId = batches.find((b) => b.id === batchId)!.subjectId;
  const myTopics = topics.filter((x) => x.subjectId === subjectId);
  const myTemplates = templates.filter((x) => x.subjectId === subjectId);
  const [templateId, setTemplateId] = useState("");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [testDate, setTestDate] = useState(today);
  const [duration, setDuration] = useState(String(initial?.durationMinutes ?? 60));
  const [instructions, setInstructions] = useState(initial?.instructions ?? INSTRUCTIONS);
  const [blueprint, setBlueprint] = useState<Blueprint>(
    initial?.blueprint ?? {
      targetMarks: "20",
      topicIds: myTopics.map((x) => x.id),
      avoidRepeats: false,
      sections: [
        { ...newSection("A"), count: 10 },
        { ...newSection("B"), marksEach: "2" },
      ],
    },
  );
  const [templateName, setTemplateName] = useState("");
  const [check, setCheck] = useState<Check | null>(null);
  const [checkError, setCheckError] = useState("");
  const latest = useRef(0);

  // Cleaned copy: unfinished typing counts as zero instead of breaking the sums.
  const clean: Blueprint = {
    ...blueprint,
    targetMarks: markOf(blueprint.targetMarks),
    sections: blueprint.sections.map((s) => ({ ...s, marksEach: markOf(s.marksEach) })),
  };
  const problems = blueprintProblems(clean);
  const incomplete =
    toUnits(clean.targetMarks) === 0 ||
    clean.sections.some((s) => s.count < 1 || toUnits(s.marksEach) === 0 || !s.title.trim());
  const payload = JSON.stringify({ batchId, blueprint: clean });

  useEffect(() => {
    if (incomplete || clean.topicIds.length === 0) return;
    const mine = ++latest.current;
    const timer = setTimeout(async () => {
      try {
        const result = await api<Check>("POST", "/api/blueprints/check", JSON.parse(payload));
        if (mine === latest.current) {
          setCheck(result);
          setCheckError("");
        }
      } catch (e) {
        if (mine === latest.current) setCheckError((e as Error).message);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [payload, incomplete, clean.topicIds.length]);

  const patch = (part: Partial<Blueprint>) => setBlueprint((b) => ({ ...b, ...part }));
  const patchSection = (i: number, part: Partial<BlueprintSection>) =>
    patch({ sections: blueprint.sections.map((s, k) => (k === i ? { ...s, ...part } : s)) });
  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  function changeBatch(id: string) {
    const next = batches.find((b) => b.id === id)!.subjectId;
    setBatchId(id);
    if (next !== subjectId) {
      setTemplateId("");
      patch({
        topicIds: topics.filter((x) => x.subjectId === next).map((x) => x.id),
        sections: blueprint.sections.map((s) => ({ ...s, topicCounts: {} })),
      });
    }
  }
  function applyTemplate(id: string) {
    setTemplateId(id);
    const template = myTemplates.find((x) => x.id === id);
    if (!template) return;
    setBlueprint(template.blueprint);
    setDuration(String(template.durationMinutes));
  }

  const create = () =>
    run(async () => {
      const { id } = await api<{ id: string }>(
        "POST",
        "/api/tests",
        {
          batchId,
          templateId: templateId || null,
          title,
          testDate,
          durationMinutes: whole(duration),
          instructions,
          blueprint: clean,
        },
        key,
      );
      router.push(`/tests/${id}/editor`);
    });

  const short = check?.sections.filter((s) => s.available < s.needed) ?? [];
  return (
    <form
      className="split"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        create();
      }}
    >
      <div className="stack">
        <div className="fields">
          <Field id="batchId" label="Class batch" error={fields.batchId}>
            <select
              {...describe("batchId", fields.batchId)}
              value={batchId}
              onChange={(e) => changeBatch(e.target.value)}
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="template" label="Start from a template">
            <select
              id="template"
              value={templateId}
              onChange={(e) => applyTemplate(e.target.value)}
            >
              <option value="">No template</option>
              {myTemplates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="title" label="Test title" error={fields.title}>
          <input
            {...describe("title", fields.title)}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <div className="fields">
          <Field id="testDate" label="Date" error={fields.testDate}>
            <input
              {...describe("testDate", fields.testDate)}
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
            />
          </Field>
          <Field id="duration" label="Minutes" error={fields.durationMinutes}>
            <input
              {...describe("duration", fields.durationMinutes)}
              inputMode="numeric"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </Field>
          <Field id="target" label="Total marks" error={fields["blueprint.targetMarks"]}>
            <input
              {...describe("target", fields["blueprint.targetMarks"])}
              inputMode="decimal"
              value={blueprint.targetMarks}
              onChange={(e) => patch({ targetMarks: e.target.value })}
            />
          </Field>
        </div>
        <Field id="instructions" label="Instructions on the paper" error={fields.instructions}>
          <textarea
            {...describe("instructions", fields.instructions)}
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </Field>
        <fieldset>
          <legend>Permitted topics</legend>
          {myTopics.map((x) => (
            <label className="check" key={x.id}>
              <input
                type="checkbox"
                checked={blueprint.topicIds.includes(x.id)}
                onChange={() =>
                  patch({
                    topicIds: toggle(blueprint.topicIds, x.id),
                    sections: blueprint.sections.map((s) => {
                      const { [x.id]: _gone, ...rest } = s.topicCounts;
                      return { ...s, topicCounts: rest };
                    }),
                  })
                }
              />
              {x.name}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            checked={blueprint.avoidRepeats}
            onChange={(e) => patch({ avoidRepeats: e.target.checked })}
          />
          Skip questions this batch already had in an approved paper
        </label>
        {blueprint.sections.map((s, i) => (
          <fieldset className="panel stack" key={i}>
            <legend className="visually-hidden">Section {s.title || i + 1}</legend>
            <div className="pair">
              <h2>Section {s.title || "?"}</h2>
              <span>{fromUnits(sectionUnits(clean.sections[i]!))} marks</span>
            </div>
            <div className="fields">
              <Field id={`title-${i}`} label="Name" error={fields[`blueprint.sections.${i}.title`]}>
                <input
                  id={`title-${i}`}
                  value={s.title}
                  maxLength={20}
                  onChange={(e) => patchSection(i, { title: e.target.value })}
                />
              </Field>
              <Field
                id={`count-${i}`}
                label="Questions"
                error={fields[`blueprint.sections.${i}.count`]}
              >
                <input
                  id={`count-${i}`}
                  inputMode="numeric"
                  value={s.count || ""}
                  onChange={(e) => patchSection(i, { count: whole(e.target.value) })}
                />
              </Field>
              <Field
                id={`marks-${i}`}
                label="Marks each"
                error={fields[`blueprint.sections.${i}.marksEach`]}
              >
                <input
                  id={`marks-${i}`}
                  inputMode="decimal"
                  value={s.marksEach}
                  onChange={(e) => patchSection(i, { marksEach: e.target.value })}
                />
              </Field>
              <Field id={`type-${i}`} label="Type">
                <select
                  id={`type-${i}`}
                  value={s.types.length === 1 ? s.types[0] : ""}
                  onChange={(e) =>
                    patchSection(i, {
                      types: e.target.value
                        ? [e.target.value as (typeof QUESTION_TYPES)[number]]
                        : [],
                    })
                  }
                >
                  <option value="">Any type</option>
                  {QUESTION_TYPES.map((x) => (
                    <option key={x} value={x}>
                      {t.type[x]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <fieldset>
              <legend>Difficulty (none ticked means any)</legend>
              <div className="actions">
                {DIFFICULTIES.map((d) => (
                  <label className="check" key={d} style={{ marginRight: 16 }}>
                    <input
                      type="checkbox"
                      checked={s.difficulties.includes(d)}
                      onChange={() => patchSection(i, { difficulties: toggle(s.difficulties, d) })}
                    />
                    {t.difficulty[d]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="stack tight">
              <legend>Questions per topic (leave blank for any)</legend>
              <div className="fields">
                {myTopics
                  .filter((x) => blueprint.topicIds.includes(x.id))
                  .map((x) => (
                    <Field id={`topic-${i}-${x.id}`} label={x.name} key={x.id}>
                      <input
                        id={`topic-${i}-${x.id}`}
                        inputMode="numeric"
                        value={s.topicCounts[x.id] || ""}
                        onChange={(e) =>
                          patchSection(i, {
                            topicCounts: { ...s.topicCounts, [x.id]: whole(e.target.value) },
                          })
                        }
                      />
                    </Field>
                  ))}
              </div>
            </fieldset>
            {blueprint.sections.length > 1 && (
              <div>
                <button
                  type="button"
                  className="btn quiet"
                  onClick={() => patch({ sections: blueprint.sections.filter((_, k) => k !== i) })}
                >
                  Remove section {s.title}
                </button>
              </div>
            )}
          </fieldset>
        ))}
        {blueprint.sections.length < 8 && (
          <div>
            <button
              type="button"
              className="btn"
              onClick={() =>
                patch({
                  sections: [
                    ...blueprint.sections,
                    newSection(String.fromCharCode(65 + blueprint.sections.length)),
                  ],
                })
              }
            >
              Add section
            </button>
          </div>
        )}
      </div>
      <aside className="stack" style={{ position: "sticky", top: 16 }}>
        <div>
          <h2>Blueprint</h2>
          <div className="figure">
            {fromUnits(blueprintUnits(clean))}{" "}
            <span className="muted">of {formatMarks(clean.targetMarks)}</span>
          </div>
          <p className="muted">marks planned</p>
        </div>
        {problems.length > 0 ? (
          <div className="notice" role="status">
            <strong>Fix this first</strong>
            <ul>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="notice info" role="status">
            The marks add up exactly.
          </div>
        )}
        {checkError && <div className="notice">{checkError}</div>}
        {check && !incomplete && clean.topicIds.length > 0 && (
          <div>
            {check.sections.map((s, i) => (
              <div className="blueprint-section pair" key={i}>
                <strong>Section {s.title}</strong>
                <span className={s.available < s.needed ? "warn" : ""}>
                  {s.available} of {s.needed} available
                </span>
              </div>
            ))}
            {short.length > 0 && (
              <p className="small muted">
                You can still create the test. Unfilled slots stay empty until you add or choose
                questions.
              </p>
            )}
          </div>
        )}
        <button
          className="btn primary wide"
          disabled={status.busy || problems.length > 0 || incomplete}
        >
          Create test
        </button>
        <ActionStatus {...status} />
        <details>
          <summary>Save this pattern as a template</summary>
          <div className="stack" style={{ paddingTop: 12 }}>
            <Field id="templateName" label="Template name" hint="An existing name is updated.">
              <input
                {...describe("templateName", undefined, true)}
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
              />
            </Field>
            <button
              type="button"
              className="btn"
              disabled={status.busy || problems.length > 0 || incomplete || !templateName.trim()}
              onClick={() =>
                run(async () => {
                  const saved = await api<{ version: number }>("POST", "/api/templates", {
                    subjectId,
                    title: templateName,
                    durationMinutes: whole(duration),
                    blueprint: clean,
                  });
                  return `Template saved, version ${saved.version}`;
                })
              }
            >
              Save template
            </button>
          </div>
        </details>
      </aside>
    </form>
  );
}
