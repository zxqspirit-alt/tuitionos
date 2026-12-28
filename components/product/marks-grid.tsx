"use client";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ActionStatus } from "@/components/ui/bits";
import { ConfirmButton } from "@/components/ui/confirm";
import { api, useAction } from "@/lib/client/api";
import { formatMarks, parseMarkEntry } from "@/lib/domain/marks";
import { studentTotal } from "@/lib/domain/results";

type Props = {
  testId: string;
  revisionId: string;
  lock: number;
  verified: boolean;
  totalMarks: string;
  questions: { id: string; position: number; max: string; topic: string }[];
  students: { id: string; code: string; values: string[] }[];
};

export function MarksGrid({
  testId,
  revisionId,
  lock,
  verified,
  totalMarks,
  questions,
  students,
}: Props) {
  const { run, fields, ...status } = useAction();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const table = useRef<HTMLTableElement>(null);
  const dirty = Object.keys(edits).length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const rows = students.map((s) => {
    const cells = questions.map((q, i) => {
      const id = `${s.id}:${q.id}`;
      const value = edits[id] ?? s.values[i]!;
      const { entry, error } = parseMarkEntry(value, q.max);
      return { id, value, max: q.max, entry, error: error ?? fields[id] };
    });
    const total = studentTotal(
      cells.map((c) => ({
        max: c.max,
        status: c.entry?.status ?? "missing",
        earned: c.entry?.status === "graded" ? c.entry.marks : null,
      })),
    );
    return { ...s, cells, total };
  });
  const errors = rows.flatMap((r) =>
    r.cells.flatMap((c, i) =>
      c.error ? [{ code: r.code, q: questions[i]!.position, text: c.error }] : [],
    ),
  );
  const incomplete = rows.filter((r) => r.total.state === "incomplete");
  const missing = incomplete.reduce((n, r) => n + r.total.missing, 0);

  function change(cell: string, original: string, value: string) {
    setEdits((old) => {
      const { [cell]: _old, ...rest } = old;
      return value === original ? rest : { ...rest, [cell]: value };
    });
  }
  /** Enter and the up and down arrows move between students, as in a spreadsheet. */
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>, row: number, column: number) {
    const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" || e.key === "Enter" ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    table.current
      ?.querySelector<HTMLInputElement>(`[data-cell="${row + step}:${column}"]`)
      ?.select();
  }
  const save = () =>
    run(async () => {
      await api("PUT", `/api/tests/${testId}/results`, {
        revisionId,
        lock,
        entries: Object.entries(edits).map(([cell, value]) => {
          const [studentCodeId, testQuestionId] = cell.split(":");
          return { studentCodeId, testQuestionId, value };
        }),
      });
      return "Marks saved";
    });

  return (
    <div className="stack">
      <div className="pair" style={{ flexWrap: "wrap", alignItems: "center" }}>
        <p className="muted">
          {verified
            ? "These marks are verified and locked."
            : "Type a mark in steps of 0.5, or AB for absent. Leave a cell blank if it is not marked yet."}
        </p>
        <div className="actions">
          <ActionStatus {...status} />
          {verified ? (
            <ConfirmButton
              label="Reopen marks"
              title="Reopen verified marks?"
              confirmLabel="Reopen marks"
              reasonLabel="Reason for the correction"
              disabled={status.busy}
              onConfirm={(reason) =>
                run(() =>
                  api("DELETE", `/api/tests/${testId}/results/verify`, {
                    revisionId,
                    lock,
                    reason,
                  }).then(() => "Reopened"),
                )
              }
            >
              <p>The reason is kept in the activity log. Verify the marks again when you finish.</p>
            </ConfirmButton>
          ) : (
            <>
              <button
                className="btn"
                disabled={status.busy || !dirty || errors.length > 0}
                onClick={save}
              >
                {dirty ? "Save marks" : "Marks saved"}
              </button>
              <ConfirmButton
                label="Verify marks"
                className="btn primary"
                title="Verify these marks?"
                confirmLabel="Verify marks"
                disabled={status.busy || dirty || incomplete.length > 0}
                onConfirm={() =>
                  run(() =>
                    api("POST", `/api/tests/${testId}/results/verify`, { revisionId, lock }).then(
                      () => "Verified",
                    ),
                  )
                }
              >
                <p>
                  Please confirm you have checked every mark against the answer papers. The marks
                  are then locked.
                </p>
              </ConfirmButton>
            </>
          )}
        </div>
      </div>
      {incomplete.length > 0 && (
        <div className="notice" role="status">
          <strong>
            {missing} {missing === 1 ? "mark is" : "marks are"} missing for{" "}
            {incomplete.map((r) => r.code).join(", ")}.
          </strong>{" "}
          Missing marks are left out of totals. They are never counted as zero.
        </div>
      )}
      {errors.length > 0 && (
        <div className="notice" role="alert">
          <strong>Correct these before saving</strong>
          <ul>
            {errors.slice(0, 8).map((e) => (
              <li key={`${e.code}-${e.q}`}>
                {e.code}, question {e.q}: {e.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="scroll" tabIndex={0} role="region" aria-label="Marks table">
        <table className="marks" ref={table}>
          <thead>
            <tr>
              <th className="code">Code</th>
              {questions.map((q) => (
                <th key={q.id} title={q.topic}>
                  Q{q.position}
                  <small>/{q.max}</small>
                </th>
              ))}
              <th className="total">Total</th>
              <th>Status</th>
              {!verified && (
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, row) => (
              <tr key={r.id}>
                <th scope="row" className="code">
                  {r.code}
                </th>
                {r.cells.map((c, column) => (
                  <td key={c.id}>
                    <input
                      data-cell={`${row}:${column}`}
                      aria-label={`${r.code}, question ${questions[column]!.position}, out of ${c.max}`}
                      aria-invalid={c.error ? true : undefined}
                      className={c.value.trim() === "" ? "blank" : ""}
                      inputMode="text"
                      autoComplete="off"
                      maxLength={6}
                      value={c.value}
                      readOnly={verified}
                      onChange={(e) => change(c.id, students[row]!.values[column]!, e.target.value)}
                      onKeyDown={(e) => onKeyDown(e, row, column)}
                    />
                  </td>
                ))}
                <td className="total">
                  {r.total.state === "absent" ? "AB" : r.total.earned}
                  {r.total.state !== "absent" && (
                    <span className="small muted"> / {r.total.outOf}</span>
                  )}
                </td>
                <td>
                  <span
                    className={`tag ${{ complete: "blue", incomplete: "amber", absent: "" }[r.total.state]}`}
                  >
                    {r.total.state === "complete"
                      ? "Complete"
                      : r.total.state === "absent"
                        ? "Absent"
                        : `${r.total.missing} missing`}
                  </span>
                </td>
                {!verified && (
                  <td>
                    <button
                      type="button"
                      className="btn quiet nowrap"
                      aria-label={`Mark absent for the whole test: ${r.code}`}
                      disabled={r.total.state === "absent"}
                      onClick={() =>
                        r.cells.forEach((c, column) => change(c.id, r.values[column]!, "AB"))
                      }
                    >
                      Mark absent
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        The paper is out of {formatMarks(totalMarks)}. A total shows the marks earned and the marks
        available on the questions that were marked.
      </p>
    </div>
  );
}
